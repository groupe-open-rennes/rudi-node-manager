import { Component } from '@angular/core'
import { ButtonComponent } from '../../../components/button/button.component'

interface User {
  id: string
  nom: string
  email: string
  tag?: string
}

@Component({
  selector: 'app-users',
  imports: [ButtonComponent],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  users: User[] = [
    { id: '6001', nom: 'Dupont', email: 'dupont@mail.com', tag: 'Admin' },
    { id: '6002', nom: 'Martin', email: 'martrg.ergerin@mail.com' },
    { id: '6003', nom: 'Durand', email: 'duranrgergd@goole.com', tag: 'Editeur' },
    { id: '6004', nom: 'Lefevre', email: 'lefergevre@mail.com', tag: 'Editeur' },
    { id: '6005', nom: 'Thomas', email: 'morefsdfs-au@mail.com' },
    { id: '6006', nom: 'Simon', email: 'simon@germail.com', tag: 'Admin' },
  ]
}
