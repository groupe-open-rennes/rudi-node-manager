export interface User {
  id: string
  username: string
  email: string
  roles: Role[] | null
}

export enum Role {
  ADMIN = 'Admin',
  EDITEUR = 'Editeur',
  LECTEUR = 'Lecteur',
}
