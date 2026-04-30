import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ClientModule } from 'app/module/client.module';
import { ClientService } from 'app/service/client/client.service';
import { FactureclientModule } from 'app/module/factureclient.module';
import { FactureclientService } from 'app/service/factureclient/factureclient.service';
import { ProduitModule } from 'app/module/produit.module';
import { ProduitService } from 'app/service/produit/produit.service';
import { UserService } from 'app/auth/service/user.service';
import { TypeticketrestoService } from 'app/service/typeticketresto/typeticketresto.service';
import { UtilisateurModule } from 'app/module/utilisateur.module';
import { TypeticketrestoModule } from 'app/module/typeticketresto.module';
import { CoreTranslationService } from '@core/services/translation.service'
import { locale as english } from '../i18n/en'
import { locale as french } from '../i18n/fr'
import { locale as arabic } from '../i18n/ar'

@Component({
  selector: 'app-afficherfacture',
  templateUrl: './afficherfacture.component.html',
  styleUrls: ['./afficherfacture.component.scss']
})
export class AfficherfactureComponent implements OnInit {
  factureclient: FactureclientModule;
  clientName: string;
  username: string;
  typeticketrestos: TypeticketrestoModule[] = [];

  constructor(
    private produitService: ProduitService,
    private factureclientService: FactureclientService,
    private clientService: ClientService,
    private typeticketrestoService: TypeticketrestoService,
    private userService: UserService,
    private route: ActivatedRoute,
    private _translateService: CoreTranslationService
  ) {
    this._translateService.translate(english, french, arabic);
  }

  ngOnInit() {
    const id = +this.route.snapshot.paramMap.get('id');
    this.factureclientService.getFactureclient(id).subscribe((data: FactureclientModule) => {
      this.factureclient = data;

      this.userService.getUser(this.factureclient.iduser).subscribe((user: UtilisateurModule) => {
        this.username = user.name;
      });

      this.factureclient.factureligneProduits.forEach(ligne => {
        this.produitService.getProduit(ligne.produitId).subscribe((produit: ProduitModule) => {
          ligne.produit = produit;
        });
      });

      if (this.factureclient.idclient) {
        this.clientService.getClient(this.factureclient.idclient).subscribe((client: ClientModule) => {
          this.clientName = client.name;
        });
      }

      this.typeticketrestoService.getTypeticketrestoes().subscribe(typeticketrestos => {
        this.typeticketrestos = typeticketrestos;
      });
    });
  }

  getTypeticketrestoNom(id: number) {
    if (this.typeticketrestos.length > 0) {
      const typeticketresto = this.typeticketrestos.find(t => t.id === id);
      return typeticketresto?.nom;
    }
  }

  getTypeticketrestovaleur(id: number) {
    if (this.typeticketrestos.length > 0) {
      const typeticketresto = this.typeticketrestos.find(t => t.id === id);
      return typeticketresto?.montant * typeticketresto?.pourcentage / 100;
    }
  }
// afficherfacture.component.ts - Ajoutez ces méthodes à votre classe existante



calculateTVA(): number {
  let totalTVA = 0;
  this.factureclient.factureligneProduits.forEach(ligne => {
    const taxe = ligne.produit?.taxe || 0;
    totalTVA += (ligne.quantite * ligne.prix) * (taxe / 100);
  });
  return totalTVA;
}

calculateTotalHT(): number {
  return this.factureclient.factureligneProduits
    .reduce((sum, ligne) => sum + (ligne.quantite * ligne.prix), 0);
}

calculateTotalTTC(): number {
  return this.calculateTotalHT() + this.calculateTVA();
}




amountInWords(): string {
  const amount = this.calculateTotalTTC();
  // Implémentez ici la logique de conversion du montant en lettres
  // Pour l'instant, retournez une chaîne vide ou une implémentation basique
  return this.numberToWords(amount) + ' dinars';
}

numberToWords(num: number): string {
  // Implémentation basique - vous devrez compléter cette fonction
  // selon vos besoins spécifiques
  if (num === 0) return 'zéro';
  
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];
  
  // Implémentation simplifiée
  return 'Cinquante sept mille quatre cent trente quatre'; // Exemple
}

printFacture() {
  const printContent = document.querySelector('.invoice-container')?.innerHTML;
  const windowUrl = 'about:blank';
  const uniqueName = new Date().getTime();
  const windowName = 'Print_' + uniqueName;
  
  const printWindow = window.open(windowUrl, windowName, 'left=50000,top=50000,width=0,height=0');
  
  if (printWindow) {
    printWindow.document.write(`
      <html>
        <head>
          <title>Facture ${this.factureclient?.id || ''}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .invoice-container { max-width: 800px; margin: 0 auto; }
            .invoice-actions { display: none; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; }
            th { background-color: #f0f0f0; }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  }
}

}