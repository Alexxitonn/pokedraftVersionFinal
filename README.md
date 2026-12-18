<div align="center">

<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png" alt="Pikachu" width="96" />
<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/6.png" alt="Charizard" width="110" />
<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/150.png" alt="Mewtwo" width="96" />

# ⚽ Pokedraft FC 🔴

**Tu club de fútbol Pokémon en el navegador: sobres TCG, química táctica, cantera, fichajes y partidos en directo.**

![JavaScript ES Modules](https://img.shields.io/badge/JavaScript-ES%20Modules-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-Canvas%20%26%20UI-e34f26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Estilos-1572b6?style=for-the-badge&logo=css3&logoColor=white)
![VS Code](https://img.shields.io/badge/Editor-Visual%20Studio%20Code-007acc?style=for-the-badge&logo=visualstudiocode&logoColor=white)
![XAMPP](https://img.shields.io/badge/Local-XAMPP%20Apache-fb7a24?style=for-the-badge)

</div>

---

## Sobre el proyecto

**Pokedraft FC** nació como un proyecto de desarrollo web en **JavaScript modular (`ES Modules`)** mezclando dos cosas que me flipan: la gestión de equipos y plantillas al estilo mánager/FUT y el universo Pokémon[cite: 2, 3]. La idea era montar algo jugable, directo y sin dependencias pesadas, probándolo iterativamente en local y puliendo cada pantalla y detalle sobre la marcha.

---

## ¿Qué se puede hacer en el juego?

* **Vestuario y Once inicial:** Elige entre varias formaciones (`4-3-3`, `4-4-2`, `4-2-3-1`, `3-4-3`, `5-3-2`), ajusta posiciones, revisa la química entre cartas y consulta la biografía de tus jugadores[cite: 3].
* **Sobres TCG y Godpacks:** Rasga sobres de Bronce, Oro o Épico, saca cartas una a una, decide si ficharlas al club o venderlas al momento y cruza los dedos para que salte un **Godpack**[cite: 3].
* **Mercado, Correo y Cantera:** Negocia fichajes, responde ofertas de otros clubes desde la bandeja de correo y haz crecer promesas en la cantera juvenil[cite: 3].
* **Entrenamiento, Liga y Copas:** Sube estadísticas con vitaminas, compite en una liga de 20 equipos, disputa torneos y vive los partidos en el canvas[cite: 2, 3].
* **Guardado automático:** Guarda tus partidas en ranuras de `localStorage` y reutiliza la caché local de la Pokédex para no tener que descargarla cada vez[cite: 2, 3].

---

## Raíz y estructura del proyecto

```text
pokedraft/
├── css/
│   ├── fix-legibilidad.css
│   └── styles.css
├── js/
│   ├── bg.js
│   ├── config.js
│   ├── engine.js
│   ├── main.js
│   ├── state.js
│   └── ui.js
└── index.html
```

| Archivo | Qué hace dentro del juego |
| :--- | :--- |
| `index.html` | Punto de entrada donde se monta toda la interfaz y se cargan hojas de estilo y módulos[cite: 2, 4]. |
| `css/styles.css` | Estilos principales del estadio, cartas, sobres, modales y distribución[cite: 3, 4]. |
| `css/fix-legibilidad.css` | Ajustes tipográficos para que las letras se lean más limpias, finas y cómodas. |
| `js/bg.js` | Animación del fondo del estadio[cite: 2, 4]. |
| `js/config.js` | Formaciones, líneas de química, sobres, vitaminas, ciudades, ligas y torneos[cite: 3, 4]. |
| `js/state.js` | Estado de la partida, ranuras de guardado, creación de liga, economía y datos de la Pokédex[cite: 3, 4]. |
| `js/engine.js` | Cálculo de stats/medias, química, simulación de partidos, rivales y caché de Pokémon[cite: 3, 4]. |
| `js/main.js` | Arranque del juego, carga de Pokédex (caché / API) y montaje de eventos y vistas[cite: 2, 4]. |
| `js/ui.js` | Pintado de pantallas, cartas, apertura de sobres, correo y animación del partido[cite: 3, 4]. |

---

## Cómo arrancarlo

Como el proyecto usa **ES Modules** (`import` / `export`), necesita servirse por HTTP (no abriendo `index.html` directamente con `file://`). Puedes lanzarlo tanto desde **Visual Studio Code** como desde **XAMPP**:

### Opción 1: Desde Visual Studio Code
1. Abre la carpeta raíz del proyecto (`pokedraft/`) en **Visual Studio Code** (`Archivo > Abrir carpeta...`)[cite: 4].
2. **Con Live Server (extensión):** Haz clic derecho sobre `index.html` y selecciona **Open with Live Server**[cite: 4].
3. **Con terminal integrada de VS Code:** Abre la terminal (`Ctrl + ñ` o `Ctrl + ` `) dentro de la carpeta raíz y levanta un servidor local rápido, por ejemplo con Python o Node:
   ```bash
   python -m http.server 5500
