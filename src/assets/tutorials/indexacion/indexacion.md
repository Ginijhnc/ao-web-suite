# Manual de Indexación

Los gráficos del juego son imágenes BMP en el cliente clásico (Alkon VB6) y PNG en AOWeb, y el cliente los carga desde su carpeta de gráficos. Los índices indican qué porción de cada imagen se recorta, cómo se arman las animaciones a partir de esos recortes y qué animaciones corresponden a cada cuerpo, cabeza, casco, arma, escudo o efecto. Indexar consiste en escribir esos índices.

Los clientes derivados de [Argentum Online Web](https://github.com/horacioMartinez/dakara-client) usan los mismos conceptos que los `.ind` clásicos (AO Alkon - Visual Basic 6), pero guardan los índices en archivos JSON de texto plano.

## 1) Los archivos de índices

Son siete, y cada uno equivale a uno de los archivos clásicos de la carpeta INIT:

| Archivo JSON    | Archivo clásico (Alkon VB6) | Contenido                                        |
| --------------- | --------------------------- | ------------------------------------------------ |
| `graficos.json` | `Graficos.ind`              | Todos los Grhs: recortes estáticos y animaciones |
| `cuerpos.json`  | `Personajes.ind`            | Cuerpos de personajes y NPCs                     |
| `cabezas.json`  | `Cabezas.ind`               | Cabezas                                          |
| `cascos.json`   | `Cascos.ind`                | Cascos equipados                                 |
| `armas.json`    | `Armas.dat`                 | Armas equipadas                                  |
| `escudos.json`  | `Escudos.dat`               | Escudos equipados                                |
| `fxs.json`      | `FXs.ind`                   | Efectos: hechizos, meditaciones, golpes, etc.    |

`graficos.json` es el único que define recortes. Los otros seis sólo agrupan Grhs que ya existen en él. Por lo tanto, primero se indexa en `graficos.json` y después se crea la entrada en el archivo correspondiente.

Cada archivo es un array de objetos, uno por entrada, y cada objeto tiene un `id`. Con ese número se lo referencia desde los demás índices y desde los dats del servidor (el `GrhIndex` del `Obj.dat`, el `Body` y `Head` de los NPCs, etc.).

## 2) El Grh estático

El Grh es la unidad mínima de la indexación. Un Grh estático es un recorte rectangular de una imagen, que también puede ser cuadrado, como los de 32 x 32. Por ejemplo, la entrada al Dungeon Marabel (en el mapa 76) es el Grh 696, que en el `Graficos.ind` clásico (Alkon VB6) se escribía así:

```
Grh696=1-9010-0-0-178-272
```

Es decir: Grh 696, de 1 frame, tomado del gráfico 9010, a partir del píxel 0 en x y 0 en y, de 178 píxeles de ancho por 272 de alto. En `graficos.json` queda así:

```json
{
	"id": 696,
	"grafico": 9010,
	"offX": 0,
	"offY": 0,
	"width": 178,
	"height": 272
}
```

![La línea Grh696=1-9010-0-0-178-272 dividida en celdas de colores, una por valor. Cada celda tiene una flecha hacia su campo en graficos.json: 696 va a id, 9010 a grafico, los dos 0 a offX y offY, 178 a width y 272 a height. El 1 indica que es un Grh estático de un frame y no tiene campo propio. Debajo, la entrada de graficos.json y la entrada al Dungeon Marabel, el archivo 9010.png de 178 x 272.](grh-696.webp?width=780&height=678)

a - `id`: el número de Grh.

b - `grafico`: el nombre del archivo de imagen, sin extensión. Puede ser un número (`9010`, que corresponde a `9010.png`) o un texto (`"a0"`, que corresponde a `a0.png`). En ambos casos es un nombre de archivo, no un id.

c - `offX` y `offY`: el píxel de la imagen donde empieza el recorte, equivalentes al "Source X" y "Source Y" de los indexadores clásicos (Alkon VB6). La coordenada 0,0 es la esquina superior izquierda de la imagen, x crece hacia la derecha e y hacia abajo.

d - `width` y `height`: el ancho y el alto del recorte, en píxeles.

`graficos.json` no guarda la cantidad de frames. Un Grh estático se distingue por tener `grafico` y una animación por tener `frames`.

Si el Grh ocupa la imagen entera, `offX` y `offY` valen 0, y `width` y `height` son las medidas de la imagen. Los offsets sólo cambian cuando una misma imagen contiene varios Grhs, como en las animaciones.

**Importante:** `offX + width` no puede superar el ancho de la imagen, ni `offY + height` el alto. Por ejemplo, en una imagen de 92 píxeles de ancho, un recorte que empieza en 70 y mide 23 llega hasta el píxel 93, que no existe, y el frame no se dibuja correctamente.

En el cliente clásico (Alkon VB6), los ítems agarrables se indexan en 32 x 32, que es el tamaño de un tile y de una casilla del inventario. Con otras medidas el ítem se ve recortado o no se ve en el inventario.

## 3) Los atlas

En el `graficos.json` que trae la suite, la mayoría de los Grhs no apunta a imágenes numeradas como `168` o `2053`, sino a `"a0"`, `"a1"` o `"x22"`, con offsets grandes y un campo `css` adicional.

Esto se debe a que el cliente web agrupa casi todas las imágenes en unas pocas imágenes grandes, llamadas atlas o spritesheets, para no cargar miles de archivos por separado. La conversión la hizo el [spritesheet a grh conversor](https://github.com/horacioMartinez/dakara-client/tree/master/tools/misc/spritesheet%20a%20grh%20conversor) de Horacio Martinez, que para cada Grh:

a - busca la posición del atlas donde quedó la imagen original.

b - suma esa posición a los offsets del Grh. Si el Grh empezaba en el píxel 25 de su imagen y la imagen quedó en la x 2477 del atlas, el nuevo `offX` es 2502.

c - guarda el número de la imagen original en `css`.

d - reemplaza `grafico` por el nombre del atlas.

Por ejemplo, el primer frame del cuerpo 1 en el `Graficos.ind` clásico (Alkon VB6) era:

```
Grh2531=1-168-0-0-25-45
```

Y en `graficos.json` es:

```json
{
	"id": 2531,
	"grafico": "a0",
	"offX": 2477,
	"offY": 2029,
	"width": 25,
	"height": 45,
	"css": 168
}
```

El ancho y el alto no cambian, sólo el punto de origen del recorte.

El campo `css` no se usa para dibujar en el mapa, pero el cliente sí lo usa en las pantallas que muestran gráficos fuera del mapa: el inventario, la bóveda, el comercio, la herrería, la carpintería y la creación de personaje. Esas pantallas no recortan el atlas, sino que cargan la imagen original desde `graficos/css/<css>.png`. Por eso un Grh nuevo que vaya a aparecer en alguna de ellas necesita su `css`, y esa imagen tiene que estar en la carpeta `graficos/css` del cliente.

Lo mismo pasa con la Poción Roja (`[OBJ38]` en el `Obj.dat`, con `GrhIndex=542`). En el `Graficos.ind` clásico (Alkon VB6) era `Grh542=1-23002-0-0-32-32`, un Grh que ocupa la imagen 23002 entera. Esa imagen quedó en la x 2952, y 2352 del atlas `a1`, así que los offsets pasan de 0, 0 a esa misma posición:

| Campo     | Salida del traductor | `graficos.json` de la suite |
| --------- | -------------------- | --------------------------- |
| `grafico` | `23002`              | `"a1"`                      |
| `offX`    | `0`                  | `2952`                      |
| `offY`    | `0`                  | `2352`                      |
| `width`   | `32`                 | `32`                        |
| `height`  | `32`                 | `32`                        |
| `css`     | no existe            | `23002`                     |

![A la izquierda, el gráfico 168 original con el Grh 2531 marcado en offX 0, offY 0. A la derecha, una porción del atlas a0 con el mismo gráfico rodeado de otros, y el Grh 2531 marcado en offX 2477, offY 2029.](atlas-168.webp?width=1115&height=828)

Un gráfico nuevo no necesariamente debe estar en un atlas. Alcanza con agregar la imagen suelta (por ejemplo `25010.png`) y escribir el Grh con `"grafico": 25010` y offsets relativos a esa imagen.

## 4) Las animaciones

Una animación es una secuencia de frames. Primero se crea un Grh estático por cada frame, y después un Grh adicional que no recorta nada y sólo lista esos Grhs en orden.

En el `Graficos.ind` clásico (Alkon VB6):

```
Grh4581=6-2531-2532-2533-2534-2535-2536-333.3333
```

Es decir: 6 frames, que son los Grhs 2531 a 2536, seguidos de la velocidad. En `graficos.json`:

```json
{
	"id": 4581,
	"frames": [2531, 2532, 2533, 2534, 2535, 2536],
	"velocidad": 333.3333
}
```

a - Cada número de `frames` tiene que ser un Grh estático existente. Una animación no puede usar otra animación como frame.

b - `velocidad` es la duración del ciclo completo, en milisegundos. El estándar es 55,5555 ms por frame, así que la velocidad es la cantidad de frames multiplicada por 55,5555: 333,3333 para 6 frames, 222,2222 para 4 y 833,3333 para 15. Más del 95% de las animaciones del juego usan ese valor. Para una animación más lenta se usa un valor mayor por frame. Los manuales de la 0.11 (Alkon VB6) usan velocidades del 1 al 4, que corresponden a otro formato y no aplican acá.

c - Todos los frames de una animación deberían tener las mismas medidas. Si no es posible, el gráfico no respeta una grilla de celdas iguales y hay que corregir la imagen.

Los indexadores clásicos (Alkon VB6) exigían que el Grh de la animación tuviera un número mayor que el de sus frames. En `graficos.json` no es necesario, porque el cliente busca cada frame por su id, pero conviene mantener esa convención. Así el archivo se lee de arriba hacia abajo con cada frame definido antes que la animación que lo usa, y sigue siendo válido si se lo vuelve a convertir al formato clásico, donde los Grhs se cargan en orden y una animación que referencia frames posteriores genera un error.

## 5) Indexar un cuerpo

Un cuerpo está formado por cuatro animaciones, una por cada dirección en la que camina.

El cuerpo 1 sale del gráfico 168, una imagen de 150 x 180 píxeles con 4 filas de frames: 6 en la primera y la segunda, 5 en la tercera y la cuarta. Las celdas miden 150 / 6 = 25 píxeles de ancho y 180 / 4 = 45 de alto, así que cada Grh mide 25 x 45.

Dentro de una fila, cada frame está 25 píxeles a la derecha del anterior, así que `offX` vale 0, 25, 50, 75, 100 y 125. Cada fila está 45 píxeles más abajo que la anterior, así que `offY` vale 0 en la primera, 45 en la segunda, 90 en la tercera y 135 en la cuarta. Cada fila es una dirección:

| Fila | Dirección | `offY` | Valores de `offX`       | Grhs        |
| ---- | --------- | ------ | ----------------------- | ----------- |
| 1    | Abajo     | 0      | 0, 25, 50, 75, 100, 125 | 2531 a 2536 |
| 2    | Arriba    | 45     | 0, 25, 50, 75, 100, 125 | 2537 a 2542 |
| 3    | Izquierda | 90     | 0, 25, 50, 75, 100      | 2543 a 2547 |
| 4    | Derecha   | 135    | 0, 25, 50, 75, 100      | 2548 a 2552 |

Por ejemplo, en el `Graficos.ind` clásico (Alkon VB6), el tercer frame de la segunda fila es `Grh2539=1-168-50-45-25-45`.

![Gráfico 168 dividido en una grilla de 6 columnas por 4 filas de 25 x 45 píxeles. Cada celda muestra el número de Grh que le corresponde, del 2531 al 2552. Arriba figuran los valores de offX y a la izquierda los de offY. Las filas son, en orden, abajo, arriba, izquierda y derecha, y las dos últimas tienen 5 frames.](cuerpo-168.webp?width=630&height=630)

Son 22 Grhs estáticos. En el `graficos.json` que trae la suite apuntan a `"a0"`, con los offsets corridos a la posición del atlas, pero el cálculo es el mismo. Luego se crean las cuatro animaciones:

```json
[
	{
		"id": 4581,
		"frames": [2531, 2532, 2533, 2534, 2535, 2536],
		"velocidad": 333.3333
	},
	{
		"id": 4582,
		"frames": [2537, 2538, 2539, 2540, 2541, 2542],
		"velocidad": 333.3333
	},
	{
		"id": 4583,
		"frames": [2543, 2544, 2545, 2546, 2547],
		"velocidad": 277.7778
	},
	{
		"id": 4584,
		"frames": [2548, 2549, 2550, 2551, 2552],
		"velocidad": 277.7778
	}
]
```

Y por último la entrada en `cuerpos.json`:

```json
{
	"id": 1,
	"up": 4582,
	"right": 4584,
	"down": 4581,
	"left": 4583,
	"offHeadX": 0,
	"offHeadY": -4
}
```

`up`, `right`, `down` y `left` son las animaciones del cuerpo caminando hacia arriba (de espaldas), hacia la derecha, hacia abajo (de frente) y hacia la izquierda.

![El cuerpo 1 con la cabeza 1 caminando en las cuatro direcciones: arriba con el Grh 4582, derecha con el 4584, abajo con el 4581 e izquierda con el 4583, a 55,5 ms por frame.](cuerpo-1-caminando.webp?width=336&height=480)

En el formato clásico (Alkon VB6), el mismo cuerpo estaba en el `Personajes.ind` (que desencodeado se ve como `cuerpos.ini`), con las cuatro direcciones numeradas como `Walk1` a `Walk4`:

```
[BODY1]
Walk1=4582	' arriba
Walk2=4584	' derecha
Walk3=4581	' abajo
Walk4=4583	' izq
HeadOffsetX=0
HeadOffsetY=-4
```

`Walk1` pasa a ser `up`, `Walk2` a `right`, `Walk3` a `down` y `Walk4` a `left`.

`offHeadX` y `offHeadY` indican, en píxeles, dónde se dibuja la cabeza respecto del cuerpo. `offHeadX` en 0 centra la cabeza y casi nunca se modifica. `offHeadY` es la altura, y un valor negativo sube la cabeza.

El cliente centra cada gráfico horizontalmente sobre el tile de 32 x 32 y apoya su borde inferior sobre el borde inferior del tile. Esto vale tanto para el cuerpo como para la cabeza, y por eso las cabezas miden 17 x 50 con la cara en la parte superior: con `offHeadY` en 0, la celda de la cabeza queda alineada con los pies del cuerpo, y `offHeadY` sólo ajusta unos pocos píxeles.

![Dos versiones del cuerpo 1 con la cabeza 1. Con offHeadY en 0 la cabeza queda hundida en el torso. Con offHeadY en -4 la cabeza sube 4 píxeles y queda sobre el cuello. Se marcan el recorte del cuerpo de 25 x 45, el tile de 32 x 32 y el recorte de la cabeza de 17 x 50, dividido en dos: arriba los 16 píxeles de la cara y abajo los 34 píxeles transparentes, que llegan hasta los pies del cuerpo.](offheady.webp?width=579&height=485)

En los índices que trae la suite, los cuerpos altos usan -4, los petisos (enanos y gnomos) 6, y los NPCs cuyo gráfico ya incluye la cabeza usan 0 en ambos campos. Los manuales clásicos (Alkon VB6) hablan de -38 y -28 porque en esas versiones las cabezas medían 17 x 16, es decir, sólo la cara. Como el borde inferior de la cabeza también se apoyaba en los pies, había que subirla 38 píxeles para llevarla al cuello. Las cabezas actuales miden 17 x 50: son la misma cara con 34 píxeles transparentes debajo, que ya hacen esa subida. Por eso los valores actuales son los clásicos más 34: -38 + 34 = -4 para los cuerpos altos, y -28 + 34 = 6 para los petisos.

El mismo procedimiento se aplica a los cuerpos de NPCs y a ropas y armaduras, que también son cuerpos.

## 6) Cabezas y cascos

Las cabezas y los cascos no tienen animación. Cada uno es un gráfico con sus cuatro vistas una al lado de la otra, así que alcanza con cuatro Grhs estáticos. La cabeza 1 sale del gráfico 2053, de 68 x 50 píxeles. 68 / 4 = 17, así que cada vista mide 17 x 50. En el `Graficos.ind` clásico (Alkon VB6) son estos cuatro Grhs:

```
Grh3000=1-2053-0-0-17-50
Grh3001=1-2053-17-0-17-50
Grh3002=1-2053-34-0-17-50
Grh3003=1-2053-51-0-17-50
```

En el `graficos.json` (AOWeb) que trae la suite, esos cuatro Grhs están en el atlas `a1`, uno al lado del otro, y conservan el número del gráfico original en `css`:

```json
[
	{
		"id": 3000,
		"grafico": "a1",
		"offX": 2729,
		"offY": 1734,
		"width": 17,
		"height": 50,
		"css": 2053
	},
	{
		"id": 3001,
		"grafico": "a1",
		"offX": 2746,
		"offY": 1734,
		"width": 17,
		"height": 50,
		"css": 2053
	},
	{
		"id": 3002,
		"grafico": "a1",
		"offX": 2763,
		"offY": 1734,
		"width": 17,
		"height": 50,
		"css": 2053
	},
	{
		"id": 3003,
		"grafico": "a1",
		"offX": 2780,
		"offY": 1734,
		"width": 17,
		"height": 50,
		"css": 2053
	}
]
```

Cada Grh mide 17 x 50, pero la cara ocupa sólo los 16 píxeles de arriba. Los 34 de abajo son transparentes y sirven para alinear la cabeza con los pies del cuerpo, como se vio con `offHeadY` en el punto 5.

![Gráfico 2053 dividido en 4 celdas de 17 x 50 píxeles, con offX 0, 17, 34 y 51. Debajo de cada celda figura su Grh y su vista: 3000 abajo, 3001 derecha, 3002 izquierda y 3003 arriba.](cabeza-2053.webp?width=420&height=430)

Y en `cabezas.json`:

```json
{
	"id": 1,
	"up": 3003,
	"right": 3001,
	"down": 3000,
	"left": 3002
}
```

`cascos.json` tiene el mismo formato. El casco 2 tiene las cuatro direcciones en 0 porque representa "sin casco", y no debe reutilizarse.

## 7) Armas y escudos

Tienen el mismo formato que las cabezas, pero cada dirección suele apuntar a una animación en lugar de a un Grh estático, porque el arma y el escudo se mueven con el paso del personaje. Se indexan igual que un cuerpo: primero los estáticos, luego las cuatro animaciones y por último la entrada en `armas.json` o `escudos.json`.

Por ejemplo, la Katana (`[OBJ124]` en el `Obj.dat`) tiene `Anim=27`. En el `Armas.dat` clásico (Alkon VB6) esa arma era:

```
[Arma27]
Dir3=19954
Dir1=19955
Dir4=19956
Dir2=19957
```

Y en `armas.json`:

```json
{
	"id": 27,
	"up": 19955,
	"right": 19957,
	"down": 19954,
	"left": 19956
}
```

El Escudo de Tortuga (`[OBJ404]`) tiene `Anim=3`. En el `Escudos.dat` clásico (Alkon VB6):

```
[ESC3]
Dir3=902 'norte
Dir1=903
Dir4=904
Dir2=905 'sur
```

Y en `escudos.json`:

```json
{
	"id": 3,
	"up": 903,
	"right": 905,
	"down": 902,
	"left": 904
}
```

En el formato clásico (Alkon VB6), el número de cada `Dir` es la dirección: `Dir1` es arriba, `Dir2` derecha, `Dir3` abajo y `Dir4` izquierda, en el orden `NORTH`, `EAST`, `SOUTH`, `WEST` con el que el cliente declara las direcciones. No importa en qué orden estén escritas las líneas ni lo que digan los comentarios: el `'norte` del escudo está en `Dir3`, que es abajo. En el JSON (AOWeb) equivalen a `up`, `right`, `down` y `left`.

Las animaciones del arma y del escudo deben tener en cada dirección la misma cantidad de frames y la misma velocidad que las del cuerpo. El cliente las reproduce a la par, así que si no coinciden, el arma o el escudo se desfasan del paso del personaje.

![Arriba, las hojas de la Katana (gráfico 16028) y del Escudo de Tortuga (gráfico 20001), con la misma grilla de 6 x 4 celdas de 25 x 45, y en cada una se marca la celda del frame que se está dibujando. Debajo de cada hoja se indica el frame actual y su Grh. Abajo, las entradas de armas.json (id 27) y escudos.json (id 3), con el campo down resaltado y una línea que lo une a la primera fila de su hoja. Entre ambas, un personaje camina hacia abajo con la Katana y el escudo equipados.](arma-escudo.webp?width=629&height=695)

El arma 2 y el escudo 2 no existen. En el AO clásico (Alkon VB6) ese número estaba reservado para "no animar", y el traductor deja ese lugar vacío.

El [traductor de índices](https://github.com/horacioMartinez/dakara-client/tree/master/tools/misc/traductor%20de%20indices%20y%20mapas), en cambio, no lee el número de cada `Dir` sino el orden de las líneas: la primera va a `down`, la segunda a `up`, la tercera a `left` y la cuarta a `right`. Como casi todos los bloques del `Armas.dat` y el `Escudos.dat` clásicos (Alkon VB6) están escritos en el orden `Dir3`, `Dir1`, `Dir4`, `Dir2`, el resultado coincide. Los que están escritos de `Dir1` a `Dir4` quedan con las direcciones cruzadas: en los índices que trae la suite son las armas 1, 3, 4, 5, 6 y 7 y el escudo 1. Antes de convertir archivos propios conviene ordenar cada bloque como `Dir3`, `Dir1`, `Dir4`, `Dir2`, o revisar el resultado en el Indexador.

## 8) FXs

Cada entrada apunta a una sola animación y define un desplazamiento en píxeles respecto del tile donde se dibuja. En el `FXs.ind` clásico (Alkon VB6), una vez desencodeado, el FX 1 era:

```
[FX1]
Animacion=115
OffsetX=0
OffsetY=32
```

Y en `fxs.json`:

```json
{
	"id": 1,
	"animacion": 115,
	"offX": 0,
	"offY": 32
}
```

`animacion` equivale a `Animacion` y es el Grh de la animación, y `offX` y `offY` equivalen a `OffsetX` y `OffsetY`. Un `offY` negativo sube el efecto y uno positivo lo baja.

El efecto se ubica igual que el cuerpo y la cabeza: centrado horizontalmente sobre el tile del personaje y con su borde inferior apoyado sobre el borde inferior del tile. Además se dibuja por encima del personaje.

Un FX siempre es una animación. Por ejemplo, el FX 13, que usa el hechizo Apocalipsis, apunta al Grh 259, una animación de 21 frames (los Grhs 238 a 258) de 145 x 145 píxeles con una velocidad de 1166,667 ms, es decir, 21 frames de 55,5 ms. Tiene `offY` en 0, así que la explosión nace a los pies del personaje y sube desde ahí.

![El FX 13 reproduciéndose sobre un personaje: la explosión crece desde sus pies, se convierte en un hongo que lo tapa y se disipa. Debajo, un contador indica el frame actual y el Grh que le corresponde, y una tira con los 21 frames, del Grh 238 al 258, marca cuál se está mostrando.](fx-apocalipsis.webp?width=455&height=539)

## 9) Los ceros

En los índices el 0 aparece con dos significados distintos.

a - Ceros sueltos en el array. `armas.json` empieza con un `0`, y en la posición del arma 2 hay otro. El traductor crea un array del tamaño del id más alto, coloca cada entrada en la posición de su id y deja un `0` en las posiciones sin uso. Esos ceros son relleno, no entradas, y la suite los descarta al subir el archivo. Por la misma razón no existe el Grh 0.

b - Ceros dentro de una entrada. `"up": 0` significa que en esa dirección no se dibuja nada. Así están el casco 2 y las 277 cabezas libres entre la 52 y la 499. En el Indexador aparecen marcadas como "(VACÍO)", y son los números disponibles para agregar cabezas nuevas.

## 10) Del .ind al JSON

El [traductor de índices](https://github.com/horacioMartinez/dakara-client/tree/master/tools/misc/traductor%20de%20indices%20y%20mapas/indices) convierte los índices clásicos (Alkon VB6) a este formato. Lee los archivos desencodeados (`Graficos.ini`, `Cabezas.ini`, `Cascos.ini`, `cuerpos.ini`, `Armas.dat`, `Escudos.dat` y `FXs.ini`) y genera los siete JSON. La equivalencia de campos es la siguiente:

| Clásico (Alkon VB6)               | JSON (AOWeb)                                 |
| --------------------------------- | -------------------------------------------- |
| `GrhN=1-grafico-sX-sY-ancho-alto` | `{ id, grafico, offX, offY, width, height }` |
| `GrhN=frames-grh1-grhN-velocidad` | `{ id, frames, velocidad }`                  |
| `Head1` a `Head4`                 | `up`, `right`, `down`, `left`                |
| `Walk1` a `Walk4`                 | `up`, `right`, `down`, `left`                |
| `Dir1` a `Dir4` (armas y escudos) | `up`, `right`, `down`, `left`                |
| `HeadOffsetX`, `HeadOffsetY`      | `offHeadX`, `offHeadY`                       |
| `Animacion`, `OffsetX`, `OffsetY` | `animacion`, `offX`, `offY`                  |

El script tiene fijo el tamaño de cada array (23653 para los gráficos, 515 para las cabezas, etc.). Si los índices a convertir tienen ids más altos, hay que aumentar esos valores antes de ejecutarlo, o el script falla.
