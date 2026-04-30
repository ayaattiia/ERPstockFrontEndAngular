import { Component, OnInit } from '@angular/core';
import { UtilisateurModule } from 'app/module/utilisateur.module';
import { UserService } from 'app/auth/service/user.service';
import { CoreTranslationService } from '@core/services/translation.service'
import { locale as english } from '../i18n/en'
import { locale as french } from '../i18n/fr'
import { locale as arabic } from '../i18n/ar'

@Component({
  selector: 'app-ajouterutilisateur',
  templateUrl: './ajouterutilisateur.component.html',
  styleUrls: ['./ajouterutilisateur.component.scss']
})
export class AjouterutilisateurComponent implements OnInit {
  salePermission: boolean = false;
  depositPermission: boolean = false;
  providerPermission: boolean = false;
  permissionValue: number = 0; 
  passwordTextType = true;
  passwordStrength: string = ''; // Force du mot de passe

  // Liste des types de contrat
  contrats: string[] = ['CDI', 'CDD', 'Saisonnaire', 'Stage'];

  newUser: UtilisateurModule = {
    id: 0,
    email: "",
    password: "",
    name: '',
    lastName: '',
    phone: null,
    role: 'Employee',
    cin: null,
    typecontrat: '',
    salaire: null,
    salairebrut: null,
    permission: 0,
    photo: '',
    token: '0',
  };
  
  constructor(private userService: UserService, private _translateService: CoreTranslationService) {
    this._translateService.translate(english, french, arabic);
  }

  ngOnInit(): void {}

  // Calcul automatique du salaire brut
  onSalaireChange() {
    if (this.newUser.salaire != null) {
      const tauxCNSS = 0.09; // 9% CNSS salarié
      const tauxImpots = 0.02; // exemple impôt retenu à la source
      const totalCharges = tauxCNSS + tauxImpots;
      this.newUser.salairebrut = Math.round(this.newUser.salaire / (1 - totalCharges));
    } else {
      this.newUser.salairebrut = null;
    }
  }

  // Vérification de la force du mot de passe
  private isPasswordStrong(password: string): boolean {
    return this.getPasswordStrength(password) === 'Strong';
  }

  // Déterminer la force du mot de passe pour l'indicateur visuel
  getPasswordStrength(password: string): string {
    if (!password) return '';
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(password)) score++;

    if (score <= 2) return 'Weak';
    if (score === 3 || score === 4) return 'Medium';
    if (score === 5) return 'Strong';
    return '';
  }

  // Mise à jour de l'indicateur de force à chaque saisie
  onPasswordInput() {
    this.passwordStrength = this.getPasswordStrength(this.newUser.password);
  }

  isAnyPermissionSelected(): boolean {
  return this.salePermission || this.depositPermission || this.providerPermission;
}

  onSubmit() {
    // Collect all missing required fields
    const missingFields = [];

    if (!this.newUser.email) {
      missingFields.push('Email');
    }
    if (!this.newUser.password) {
      missingFields.push('Mot de passe');
    }
    if (!this.newUser.name) {
      missingFields.push('Prénom');
    }
    if (!this.newUser.lastName) {
      missingFields.push('Nom');
    }

    // Check Employee-specific fields
    if (this.newUser.role === 'Employee') {
      if (!this.newUser.typecontrat) {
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
    if (!emailRegex.test(this.newUser.email)) {
      alert('Veuillez entrer une adresse email valide.');
      return;
    }

    // Vérification de la force du mot de passe
    if (!this.isPasswordStrong(this.newUser.password)) {
      alert('Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial.');
      return;
    }
    // Set permissions for Employee role
    if (this.newUser.role === 'Employee') {
      let permissionValue = 0;
      if (this.salePermission) permissionValue += 1;
      if (this.depositPermission) permissionValue += 2;
      if (this.providerPermission) permissionValue += 4;
      this.newUser.permission = permissionValue;
    }

    this.userService.addUser(this.newUser).subscribe(
      (response) => {
        console.log(response);
        this.newUser = {
          id: 0,
          email: null,
          password: null,
          name: '',
          lastName: '',
          phone: null,
          role: 'Employee',
          cin: null,
          typecontrat: '',
          salaire: null,
          salairebrut: null,
          permission: 0,
          photo: '',
          token: '0'
        };
        this.passwordStrength = '';
        alert('New User added successfully!');
      },
      (error) => {
        console.log(error);
        alert(error);
      }
    );
  }
}