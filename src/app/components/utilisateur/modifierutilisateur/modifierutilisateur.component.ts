import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilisateurModule } from 'app/module/utilisateur.module';
import { UserService } from 'app/auth/service/user.service';
import { CoreTranslationService } from '@core/services/translation.service';
import { locale as english } from '../i18n/en';
import { locale as french } from '../i18n/fr';
import { locale as arabic } from '../i18n/ar';

// Définir ici le type de ton utilisateur
interface Utilisateur {
  name: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  cin?: number | null;
  typecontrat?: string;
  salaire?: number | null;
  salairebrut?: number | null;
  permission: number;
 
}

@Component({
  selector: 'app-modifierutilisateur',
  templateUrl: './modifierutilisateur.component.html',
  styleUrls: ['./modifierutilisateur.component.scss']
})
export class ModifierutilisateurComponent implements OnInit {
  userId: number;
  user: UtilisateurModule = {
    id: 0,
    name: '',
    lastName: '',
    email: '',
    phone: 0, // maintenant en number
    role: 'Employee',
    cin: null,
    typecontrat: '',
    salaire: null,
    salairebrut: null,
    permission: 0,
    password: '',
    photo: ''
  };

  salePermission = false;
  depositPermission = false;
  providerPermission = false;

  contrats = ['CDI', 'CDD', 'Stage'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private _translateService: CoreTranslationService
  ) {
    this._translateService.translate(english, french, arabic);
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const idParam = params.get('id');
      this.userId = idParam ? +idParam : 0;

      this.userService.getUser(this.userId).subscribe(user => {
        if (user) {
          this.user = user;

          // Décoder les permissions
          this.salePermission = (user.permission & 1) !== 0;
          this.depositPermission = (user.permission & 2) !== 0;
          this.providerPermission = (user.permission & 4) !== 0;
        }
      });
    });
  }

  onSalaireChange() {
    if (this.user.salaire != null) {
      this.user.salairebrut = Math.round(this.user.salaire * 1.12); 
    }
  }


  isAnyPermissionSelected(): boolean {
  return this.salePermission || this.depositPermission || this.providerPermission;
}

  onSubmit() {
    // Collect all missing required fields
    const missingFields = [];

    if (!this.user.email) {
      missingFields.push('Email');
    }
    if (!this.user.name) {
      missingFields.push('Prénom');
    }
    if (!this.user.lastName) {
      missingFields.push('Nom');
    }

    // Check Employee-specific fields
    if (this.user.role === 'Employee') {
      if (!this.user.typecontrat) {
        missingFields.push('Type de contrat');
      }
      if (!this.isAnyPermissionSelected()) {
        missingFields.push('Au moins une permission');
      }
    }

    // Show alert if any required fields are missing
    if (missingFields.length > 0) {
      alert(`Veuillez remplir les champs obligatoires suivants :\n• ${missingFields.join('\n• ')}`);
      return;
    }

    // Validate email format
    const emailRegex = /\S+@\S+\.\S+/;
    if (!emailRegex.test(this.user.email)) {
      alert('Veuillez entrer une adresse email valide.');
      return;
    }

    // Calcul des permissions
    let permissionValue = 0;
    if (this.salePermission) permissionValue += 1;
    if (this.depositPermission) permissionValue += 2;
    if (this.providerPermission) permissionValue += 4;
    this.user.permission = permissionValue;

    this.userService.updateUser(this.user).subscribe(
      response => {
        console.log(response);
        alert('Utilisateur mis à jour avec succès !');
        this.router.navigate(['/utilisateur/lister']);
      },
      error => {
        console.error(error);
        alert('Erreur lors de la mise à jour de l’utilisateur.');
      }
    );
  }
}
