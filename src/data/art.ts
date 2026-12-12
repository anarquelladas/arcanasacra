// Tu gabinete de piezas. Sube las imágenes a /public/arte/ y añade una entrada.
// - kind: 'tattoo' | 'drawing' | 'flash'
// - size: cómo de grande es el hueco en el gabinete ('s' | 'm' | 'l' | 'tall' | 'wide')
// Las entradas sin `src` muestran un marco vacío "your art here" hasta que pongas tu imagen.
// Para sustituir uno: añade `src: '/arte/mi-pieza.jpg'`, cambia `title` y borra `note`.

export type ArtKind = 'tattoo' | 'drawing' | 'flash';
export type Slot = 's' | 'm' | 'l' | 'tall' | 'wide';

export interface ArtPiece {
  title: string;
  kind: ArtKind;
  year?: string;
  note?: string;
  src?: string;
  size: Slot;
}

const soon = 'Placeholder: my own work will go here.';

export const art: ArtPiece[] = [
  { title: 'Tattoo · coming soon', kind: 'tattoo', size: 'tall', note: soon },
  { title: 'Flash · coming soon', kind: 'flash', size: 'wide', note: soon },
  { title: 'Drawing · coming soon', kind: 'drawing', size: 'tall', note: soon },
  { title: 'Tattoo · coming soon', kind: 'tattoo', size: 'm', note: soon },
  { title: 'Drawing · coming soon', kind: 'drawing', size: 'm', note: soon },
  { title: 'Flash · coming soon', kind: 'flash', size: 'tall', note: soon },
  { title: 'Tattoo · coming soon', kind: 'tattoo', size: 'wide', note: soon },
  { title: 'Drawing · coming soon', kind: 'drawing', size: 'm', note: soon },
  { title: 'Flash · coming soon', kind: 'flash', size: 'tall', note: soon },
  { title: 'Tattoo · coming soon', kind: 'tattoo', size: 'wide', note: soon },
  { title: 'Drawing · coming soon', kind: 'drawing', size: 'm', note: soon },
  { title: 'Tattoo · coming soon', kind: 'tattoo', size: 'tall', note: soon },
  { title: 'Flash · coming soon', kind: 'flash', size: 'tall', note: soon },
  { title: 'Drawing · coming soon', kind: 'drawing', size: 'm', note: soon },
];
