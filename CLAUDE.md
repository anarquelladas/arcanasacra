# Arcana Sacra — memoria del proyecto

Web personal de **Ann** (así se llama en la web, no "Ana"; GitHub `anarquelladas`), dominio `arcanasacra.net` (registrado en Cloudflare).
Une dos facetas: **tatuaje / dibujo** (marca "Arcana Sacra") y **portfolio de programación** para buscar trabajo
(trabaja con Laravel/PHP; quiere mostrar TypeScript, React, Python y agentes de IA).

- Ana habla en **español**; la **web está en inglés** (no hacen falta tildes ni eñes en la web).
- Repo local: `C:\Users\Ana Arquelladas\Documents\GitHub\arcanasacra` (rama `main`, remoto `github.com/anarquelladas/arcanasacra`, primer commit "first version").
  Ana tiene GitHub Desktop vinculado a su cuenta `anarquelladas`. Trabajo con ramas: crear rama → cambios → commit → push → PR a `main`.
- Historial completo de decisiones y estado: `docs/HISTORIA.md`. Léelo al empezar una sesión nueva.
- Despliegue: GitHub → Cloudflare (Workers & Pages), build `npm run build`, salida `dist`, `NODE_VERSION=22`.

## Comandos

Requisitos: Node 22+, Python 3 con `pip install numpy opencv-python scipy pillow` (solo para los scripts de imágenes).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build
python3 scripts/contrast.py foto.jpg public/objetos/nombre.webp --width 900   # foto → alto contraste
python3 scripts/textures.py                                                   # regenera texturas
python3 scripts/medallion.py   # retratos de Elvira para el marco (necesita las fotos as-elv*.jpg en la carpeta actual)
python3 scripts/blood.py       # goteo y gota de sangre
```

## Estructura

| Ruta | Qué es |
| --- | --- |
| `src/pages/` | `index` (mesa de curiosidades), `art`, `code`, `about`, `contact`, `404` |
| `src/components/Altar.tsx` | Portada: objetos arrastrables, rótulos al pasar, ojo que sigue al cursor, palmatoria que apaga la luz |
| `src/components/Cabinet.tsx` | Gabinete de Art: filtros, cajones, visor en óvalo (teclado ← → Esc) |
| `src/components/TarotSpread.tsx` | Code: repos de GitHub como cartas de tarot que se giran |
| `src/components/Letter.tsx` | Contact: sobre con lacre que se rompe |
| `src/components/Stamp.tsx` | `Stamp`, `Dual`, `MothStamp`: imágenes en dos tintas (noche/día) |
| `src/components/engravings/` | Solo defs SVG auxiliares (papel, lacre, halo). **No** añadir dibujos vectoriales nuevos |
| `src/data/site.ts`, `src/data/art.ts` | Textos, enlaces, herramientas y piezas del gabinete |
| `src/lib/github.ts` | Lee repos públicos con el topic `portfolio` al compilar (cartas de ejemplo si no hay) |
| `public/objetos/*.webp` | Imágenes en tinta hueso (modo noche) · `public/objetos/ink/*.webp` en tinta negra (modo día) |
| `scripts/contrast.py` | Recorta (GrabCut) y pasa fotos a alto contraste tipo sello |
| `scripts/lineart.py` | Igual para grabados de línea o fondos difíciles (modos ink / white / sat) |
| `scripts/blood.py` | (en desuso) goteo de sangre; ahora `src/components/Blood.tsx` |
| `scripts/wax-seal.mjs` | Genera `public/objetos/seal.webp` (lacre granate con relieve y una A; necesita playwright) |
| `.claude/agents/` | Subagentes del proyecto (ver abajo) |

## Dirección de arte (lo aprendido con Ana — respetarlo siempre)

Lo que **le gusta**:
- Imágenes **de alto contraste tipo sello / grabado entintado**, hechas a partir de **fotos o grabados reales**
  (sus referencias: hojas de sellos victorianos — daga, frasco, crucifijo, pistola, rejas, lámparas).
- Ornamental, *southern gothic*, antiguo, rococó, pero **limpio y con aire**.
- Tipografía caligráfica con grandes floreos: **Sacra Script** (hecha por Ann con IA, sin licencia de terceros; usarla grande, 48 px o más). Respaldo libre: **Ballet**. Billa Mount ya no se usa.
  Texto en **Cormorant Garamond**, versalitas en **Cormorant SC**.
- Interacción mediante **objetos/imágenes**, no botones típicos. El ojo central que sigue al cursor.
- Portada con **pocas piezas y grandes**, ordenadas (no muchas pequeñas y desordenadas).
- Vibra **brujil y vampírica**: bola de cristal, daga, velas/candelabro, veneno, murciélagos, calaveras, **sangre** (único color: rojo).
- Polillas **feas y oscuras** (esfinge de la calavera, polilla moteada), no "mariposas pomposas".
- Le encanta **Elvira, Mistress of the Dark**: pidió verla en imagen. Se usan fotos promocionales CC BY 2.0 (Orange County Archives): tres retratos suyos (`elvira-a/b/c`) dentro de un marco ovalado de forja negra (el que mandó Ana; menos recargado que el de Cuvilliés) en el centro; los iris siguen al cursor y al pulsar cambia de retrato y su figura está en About y en el gabinete. Nunca dibujarla; solo fotos con licencia libre y con crédito. Riesgo: derechos de imagen/marca → presentarlo como homenaje.
- Modo noche (hueso sobre negro) y modo día (tinta negra sobre papel, como sellos estampados).

Lo que **no le gusta** (ya lo rechazó):
- Dibujos vectoriales/lineales hechos a mano en SVG ("quedan cutres"), aunque se pasen a sello.
- Dorados, placas de latón, cortinas de terciopelo, brillitos, estrellitas, rastro de polvo: "hortero".
- Hacerlo **más pequeño** cuando pide "más bonito": quiere más belleza, no menos tamaño.
- Diseños genéricos "que se nota que son de IA".

Paleta: fondo `#0e0d0b` + textura pizarra; hueso `#e9dfc8`; tinta `#1a1611`; único acento: rojo sangre/lacre.
Sangre: `src/components/Blood.tsx`, simulada en canvas (banda fina en el borde superior de la portada de la que cuelgan gotas que crecen, se estiran y caen; filtro SVG "goo"). **Oscura** (granate casi negro) y saliendo siempre del borde superior de la página. `blood-drip.webp` ya no se usa (guardada); `blood-drop.webp` sigue en la daga.

## Imágenes y licencias

- Fuentes válidas: dominio público o licencias que permiten uso comercial (PD, CC0, CC BY, CC BY-SA con crédito).
- Wikimedia Commons funciona desde el navegador; **la Met y el Art Institute bloquean navegadores automatizados**.
- Créditos actuales (pie de la web y README): Walters Art Museum (PD), The Met (*Lover's Eyes*, bola de cristal, candelabro de Pugin; CC0),
  Haeckel y Vesalius (PD), Wellcome Collection (frasco de veneno, CC BY 4.0), Didier Descouens (polillas, CC BY-SA), Tarot World Project (*L'Étoile*, CC BY-SA).
- **No** usar las hojas de sellos que Ana mandó como referencia: parecen un producto comercial.
- Fuente Sacra Script en `public/fonts/sacra-script.woff2` y `.otf`.

## Convenciones de código

- Astro + TypeScript estricto + islas React (`client:load` / `client:visible`). CSS por componente, variables en `src/styles/global.css`.
- Temas con `:root[data-theme='light']`; nada de colores fijos nuevos: usar `--bg`, `--ink`, `--surface`, `--veil`…
- Toda imagen nueva necesita sus dos versiones (`objetos/x.webp` y `objetos/ink/x.webp`) y se pinta con `Stamp`/`Dual`.
- Respetar `prefers-reduced-motion`. Accesibilidad: rótulos `aria-label` en objetos-puerta.
- Antes de dar algo por hecho: `npm run build` y captura con Playwright (escritorio 1440×900 y móvil 390×844).

## Hoja de ruta y ramas

- **Orden del trabajo: `docs/ROADMAP.md`** (todos los agentes lo leen y lo actualizan).
- `main` = producción, solo Ana la toca (PR `develop` → `main`). `develop` = integración. `feat/<id>-<slug>` = una rama por tarea desde `develop`.

## Subagentes

`project-manager` (coordina; empieza por aquí), `art-director`, `image-alchemist`, `frontend-artisan`, `portfolio-keeper`, `scribe`,
`qa-tester` (capturas e informe tras cada cambio), `license-auditor` (licencias y créditos) — en `.claude/agents/`,
cada uno con memoria propia en `.claude/agent-memory/<nombre>/MEMORY.md`.
