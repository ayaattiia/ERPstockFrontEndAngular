import { Component, OnInit } from '@angular/core';
import { CategorieModule } from 'app/module/categorie.module';
import { CategorieService } from 'app/service/categorie/categorie.service';
import { CoreTranslationService } from '@core/services/translation.service'
import { locale as english } from '../i18n/en'
import { locale as french } from '../i18n/fr'
import { locale as arabic } from '../i18n/ar'

@Component({
  selector: 'app-ajoutercategorie',
  templateUrl: './ajoutercategorie.component.html',
  styleUrls: ['./ajoutercategorie.component.scss']
})
export class AjoutercategorieComponent implements OnInit {
  newCategorie: CategorieModule = {
    id: 0,
    titre: '',
    description: '',
    parentid: null,
  };

  categories: CategorieModule[] = [];

  constructor(
    private categorieService: CategorieService,
    private _translateService: CoreTranslationService
  ) {
    this._translateService.translate(english, french, arabic);
  }

  ngOnInit(): void {
    this.categorieService.getCategories().subscribe(
      (response) => {
        this.categories = response;
      },
      (error) => {
        console.log(error);
        alert('Error loading categories!');
      }
    );
  }

  onSubmit() {
    // 🔴 Vérification basique : le titre est obligatoire
    if (!this.newCategorie.titre || this.newCategorie.titre.trim() === '') {
      alert('Le champ titre est obligatoire.');
      return;
    }

    // tu peux ajouter d’autres conditions si description obligatoire par exemple
    if (!this.newCategorie.description || this.newCategorie.description.trim() === '') {
      alert('La description est obligatoire.');
      return;
    }

    const newCategorie = new CategorieModule();
    newCategorie.titre = this.newCategorie.titre.trim();
    newCategorie.description = this.newCategorie.description.trim();
    newCategorie.parentid = this.newCategorie.parentid;

    this.categorieService.addCategorie(newCategorie).subscribe(
      (response) => {
        console.log(response);
        this.newCategorie = {
          id: null,
          titre: '',
          description: '',
          parentid: null,
        };
        alert('Nouvelle catégorie ajoutée avec succès !');
      },
      (error) => {
        console.log(error);
        alert('Erreur lors de l\'ajout de la catégorie !');
      }
    );
  }
}
