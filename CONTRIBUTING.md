# Cómo aportar a Pulso Estelar

¡Gracias por querer ayudar! Así trabajamos en equipo sin pisarnos.

## Pasos

1. **Pide acceso** al dueño del repositorio (te agrega como colaborador) o haz un *fork*.
2. **Crea una rama** con un nombre que diga qué haces:
   `git checkout -b nuevo-minijuego-estrellas`
3. **Haz tus cambios** en `index.html` y pruébalos abriendo el archivo en el navegador.
4. **Guarda y sube** tus cambios:
   ```
   git add .
   git commit -m "Agrega minijuego de estrellas"
   git push origin nuevo-minijuego-estrellas
   ```
5. **Abre un Pull Request** en GitHub y explica qué cambiaste. Alguien lo revisa antes de unirlo a `main`.

> No subas cambios directo a `main`: lo que está en `main` es lo que se publica en GitHub Pages.

## Regla de oro: accesibilidad

Todo lo nuevo debe poder usarlo la misma gente que el juego ya incluye. Antes de abrir tu Pull Request, revisa:

- [ ] ¿Se puede jugar con **un solo botón** o una sola tecla?
- [ ] ¿Cada sonido importante tiene una **señal visual** y un **subtítulo**?
- [ ] ¿El texto y los botones tienen **contraste de al menos 4,5:1**? (Verifícalo en https://webaim.org/resources/contrastchecker/)
- [ ] ¿La información **no depende solo del color** (usa también formas, símbolos o texto)?
- [ ] ¿Los botones miden **al menos 44 px** y tienen texto, no solo ícono?
- [ ] ¿Las imágenes nuevas tienen **texto alternativo**?

## Ideas para empezar

- Un segundo minijuego (por ejemplo, Bit rebotando estrellas).
- Más canciones o patrones de ritmo.
- Opción para cambiar la tecla de juego.
- Traducción al inglés o al kichwa.
