# Pulso Estelar 🎵🤖

Videojuego de ritmo **accesible** de un solo botón, hecho con HTML, CSS y JavaScript (sin librerías ni instalación).

Bit, un pequeño robot DJ, atrapa en su tornamesa los discos que le lanza Zib, un alien verde. Zib cuenta **"1, 2, ¡YA!"** y tú tocas justo cuando el disco llega.

**▶ Jugar:** https://TU-USUARIO.github.io/pulso-estelar/ *(se activa con GitHub Pages)*

## Cómo se juega

- Toca el botón **TOCA**, cualquier parte de la pantalla o cualquier tecla en el momento del **¡YA!**.
- Empieza por **PRÁCTICA** (4 rondas fáciles) y luego **JUGAR** (12 rondas; cada 4.ª ronda llegan dos discos).
- **Pausa** con el botón o con la tecla `Esc`.
- En el celular, juega en horizontal.

## Accesibilidad (WCAG y diseño universal)

El juego se diseñó para tres usuarios: una persona con **baja visión**, una persona **sorda** y una persona que **solo usa una mano**.

| # | Elemento | Principio |
|---|----------|-----------|
| 1 | Contraste alto: blanco sobre morado (16,6:1) y morado sobre amarillo (11,5:1) | Perceptible |
| 2 | Texto alternativo en el dibujo del menú y en la escena del juego | Perceptible |
| 3 | Subtítulos con el nombre de quien habla y los sonidos entre corchetes | Perceptible |
| 4 | El ritmo también se ve y se siente: borde que late, puntos de "Pulso", personajes que bailan y vibración | Perceptible |
| 5 | Botones grandes (mín. 44 px), con texto e ícono, en orden lógico y con foco visible | Operable / Comprensible |
| 6 | Pausa siempre en la misma esquina; también se pausa sola al cambiar de app | Operable |
| 7 | Un solo botón (o toda la pantalla) y velocidad lenta, normal o rápida | Operable |
| 8 | Las señales no dependen del color: «1 · 2 · ¡YA!», ✔ ¡BIEN!, ≈ ¡CASI!, ✕ ¡UPS!; texto ajustable de 100 % a 160 % | Perceptible / Robusto |
| 9 | Modo práctica que se puede repetir | Comprensible |

## Estructura

```
index.html   ← todo el juego (HTML, CSS y JavaScript en un solo archivo)
README.md    ← este archivo
CONTRIBUTING.md ← cómo aportar
```

## Probarlo en tu computadora

Descarga el repositorio y abre `index.html` con doble clic en tu navegador. No hace falta instalar nada.

## ¿Quieres aportar?

Lee [CONTRIBUTING.md](CONTRIBUTING.md). Ideas: nuevos minijuegos, más canciones, nuevos personajes o más opciones de accesibilidad.
