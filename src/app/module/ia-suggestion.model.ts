export interface IASuggestion {
  type: 'reapprovisionnement' | 'remise' | 'aucune';
  produit: string;
  message?: string;
  raison?: string;
  quantite_suggeree?: number;
  remise_suggeree?: number;
  delai?: number;
}
