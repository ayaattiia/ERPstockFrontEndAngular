import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListerrapportComponent } from './listerrapport.component';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';

describe('ListerrapportComponent', () => {
  let component: ListerrapportComponent;
  let fixture: ComponentFixture<ListerrapportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ListerrapportComponent ],
      imports: [ HttpClientTestingModule, FormsModule ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ListerrapportComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize without errors', () => {
    expect(component.produits).toEqual([]);
    expect(component.factureclients).toEqual([]);
  });
});
