import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { ProduitModule } from 'app/module/produit.module';
import { ProduitService } from 'app/service/produit/produit.service';
import { FactureclientModule } from 'app/module/factureclient.module';
import { FactureclientService } from 'app/service/factureclient/factureclient.service';
import { RangementService } from 'app/service/rangement/rangement.service';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as english } from '../i18n/en';
import { locale as french } from '../i18n/fr';
import { locale as arabic } from '../i18n/ar';

interface StockStat {
  produit: string;
  stock: number;
  stockpiece: number;
}

interface IASuggestion {
  type: 'reapprovisionnement' | 'remise' | 'aucune';
  produit: string;
  message?: string;
  raison?: string;
  quantite_suggeree?: number;
  remise_suggeree?: number;
  delai?: number;
}

@Component({
  selector: 'app-listerrapport',
  templateUrl: './listerrapport.component.html',
  styleUrls: ['./listerrapport.component.scss']
})
export class ListerrapportComponent implements OnInit {

  produits: ProduitModule[] = [];
  factureclients: FactureclientModule[] = [];

  fromDate: Date;
  toDate: Date;
  rapport = false;
  loading = false;

  totalSell = 0;
  totalRevenue = 0;

  mostSoldProducts: (ProduitModule & { quantitySold: number })[] = [];
  mostProfitableProducts: (ProduitModule & { totalRevenue: number })[] = [];
  unsoldProducts: ProduitModule[] = [];
  stockStats: StockStat[] = [];

  mostSoldProductNames: string[] = [];
  mostSoldProductQuantities: number[] = [];
  mostProfitableProductNames: string[] = [];
  mostProfitableProductRevenues: number[] = [];

  iaSuggestions: IASuggestion[] = [];
  iaLoading = false;

  constructor(
    private produitService: ProduitService,
    private factureclientService: FactureclientService,
    private rangementService: RangementService,
    private _translateService: CoreTranslationService,
    private http: HttpClient
  ) {
    this._translateService.translate(english, french, arabic);
  }

  ngOnInit(): void {
    this.produitService.getProduits().subscribe(produits => {
      this.produits = produits;
      this.loadStockStats();
    });
  }

  loadStockStats(callback?: () => void) {
    this.rangementService.getRangements().subscribe(rangements => {
      this.stockStats = rangements.map(r => ({
        produit: this.produits.find(p => p.id === r.idproduit)?.nom || `Produit ID ${r.idproduit}`,
        stock: r.stock,
        stockpiece: r.stockpiece
      }));
      if (callback) callback();
    });
  }

  getStockForProduct(productName: string): number {
    const stat = this.stockStats.find(s =>
      s.produit.trim().toLowerCase() === productName.trim().toLowerCase()
    );
    return stat?.stock ?? 0;
  }

  getStockPieceForProduct(productName: string): number {
    const stat = this.stockStats.find(s =>
      s.produit.trim().toLowerCase() === productName.trim().toLowerCase()
    );
    return stat?.stockpiece ?? 0;
  }

  generateReport() {
    if (!this.fromDate || !this.toDate) {
      alert('Veuillez sélectionner les dates.');
      return;
    }

    this.rapport = true;
    this.loading = true;

    const fromDate = new Date(this.fromDate);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date(this.toDate);
    toDate.setHours(23, 59, 59, 999);

    this.loadStockStats(() => {
      this.factureclientService.getFacturesByDateRange(fromDate, toDate)
        .subscribe(factureclients => {
          this.factureclients = factureclients;

          // Quantités vendues
          const produitsQuantiteMap = new Map<number, number>();
          factureclients.forEach(({ factureligneProduits }) => {
            factureligneProduits.forEach(({ produitId, quantite }) => {
              const currentQuantite = produitsQuantiteMap.get(produitId) ?? 0;
              produitsQuantiteMap.set(produitId, currentQuantite + quantite);
            });
          });

          this.mostSoldProducts = this.produits
            .map(produit => ({ ...produit, quantitySold: produitsQuantiteMap.get(produit.id) ?? 0 }))
            .filter(p => p.quantitySold > 0)
            .sort((a, b) => b.quantitySold - a.quantitySold);

          this.mostSoldProductNames = this.mostSoldProducts.map(p => p.nom);
          this.mostSoldProductQuantities = this.mostSoldProducts.map(p => p.quantitySold);

          // Revenus
          const produitsRevenueMap = new Map<number, number>();
          factureclients.forEach(({ factureligneProduits }) => {
            factureligneProduits.forEach(ligne => {
              const revenue = (ligne.prix - ligne.prixfournisseur) * ligne.quantite;
              const currentRevenue = produitsRevenueMap.get(ligne.produitId) ?? 0;
              produitsRevenueMap.set(ligne.produitId, currentRevenue + revenue);
            });
          });

          this.mostProfitableProducts = this.produits
            .map(produit => ({ ...produit, totalRevenue: produitsRevenueMap.get(produit.id) ?? 0 }))
            .filter(p => p.totalRevenue > 0)
            .sort((a, b) => b.totalRevenue - a.totalRevenue);

          this.mostProfitableProductNames = this.mostProfitableProducts.map(p => p.nom);
          this.mostProfitableProductRevenues = this.mostProfitableProducts.map(p => p.totalRevenue);

          // Produits non vendus
          const soldProduitIds = new Set(produitsQuantiteMap.keys());
          this.unsoldProducts = this.produits.filter(p => !soldProduitIds.has(p.id));

          // Totaux
          this.totalSell = factureclients.reduce((sumFacture, fc) => {
            return sumFacture + fc.factureligneProduits.reduce((sumLigne, ligne) => sumLigne + ligne.prix * ligne.quantite, 0);
          }, 0);

          this.totalRevenue = factureclients.reduce((sumFacture, fc) => {
            return sumFacture + fc.factureligneProduits.reduce((sumLigne, ligne) => sumLigne + (ligne.prix - ligne.prixfournisseur) * ligne.quantite, 0);
          }, 0);

          this.loading = false;

          // Appel à l'IA
          this.callIAForAnalysis();
        }, () => {
          this.loading = false;
        });
    });
  }

  callIAForAnalysis() {
    this.iaLoading = true;

    const salesHistory = this.factureclients.map(fc =>
      fc.factureligneProduits.map(ligne => ({
        produitId: ligne.produitId,
        quantite: ligne.quantite,
        date: fc.datefacture
      }))
    );

    const payload = {
      totalSell: this.totalSell,
      totalRevenue: this.totalRevenue,
      mostSoldProducts: this.mostSoldProducts,
      mostProfitableProducts: this.mostProfitableProducts,
      unsoldProducts: this.unsoldProducts,
      stockStats: this.stockStats,
      salesHistory: salesHistory
    };

    this.http.post<{ suggestions: IASuggestion[] }>('http://localhost:8000/analyse', payload)
      .subscribe({
        next: (res) => {
          this.iaSuggestions = res.suggestions;

        },
        error: (err) => {
          console.error('Erreur IA:', err);
          this.iaSuggestions = [{
            type: 'aucune',
            produit: '',
            message: 'Erreur lors de la connexion à l’IA.'
          }];

        }
      });
  }

// Méthode pour accepter une suggestion
acceptSuggestion(s: IASuggestion, index: number) {
  alert(`✔ Suggestion acceptée : ${s.produit} (${s.type})`);
  // Supprime la suggestion de la liste
  this.iaSuggestions.splice(index, 1);
}

// Méthode pour modifier une suggestion
editSuggestion(s: IASuggestion, index: number) {
  const newValue = prompt(
    `Modifier la suggestion pour ${s.produit} (${s.type})\nValeur actuelle: ${s.message || ''}`,
    s.message || ''
  );
  if (newValue !== null) {
    s.message = newValue; // mettre à jour la valeur
    alert(`✏ Suggestion modifiée et acceptée pour : ${s.produit}`);
    // Supprime la suggestion après modification
    this.iaSuggestions.splice(index, 1);
  }
}

// Méthode pour supprimer une suggestion
dismissSuggestion(index: number) {
  if (confirm("❌ Voulez-vous vraiment annuler cette suggestion ?")) {
    alert("Suppression confirmée mais la suggestion reste visible !");
    // On ne retire pas la suggestion, elle reste affichée
  }
}


}
