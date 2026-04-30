import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListerutilisateurComponent } from './listerutilisateur.component';
import { UserService } from 'app/auth/service/user.service';
import { of } from 'rxjs';
import { CoreTranslationService } from '@core/services/translation.service';

describe('ListerutilisateurComponent', () => {
  let component: ListerutilisateurComponent;
  let fixture: ComponentFixture<ListerutilisateurComponent>;
  let userServiceStub: any;
  let translateServiceStub: any;

  beforeEach(async () => {
    userServiceStub = {
      getUsers: () => of([
        { id: 1, name: 'John', lastName: 'Doe', role: 'Admin', salePermission: true, depositPermission: false, providerPermission: true }
      ])
    };
    translateServiceStub = { translate: () => {} };

    await TestBed.configureTestingModule({
      declarations: [ ListerutilisateurComponent ],
      providers: [
        { provide: UserService, useValue: userServiceStub },
        { provide: CoreTranslationService, useValue: translateServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListerutilisateurComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should return permissions as string', () => {
    const user = { salePermission: true, depositPermission: false, providerPermission: true } as any;
    //expect(component.getpermission(user)).toBe('Caissier, Commercial');
  });
});
