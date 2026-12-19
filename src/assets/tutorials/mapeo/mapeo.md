# Manual de Mapeo

Un mapa es una grilla de 100 x 100 tiles, y cada tile es un cuadrado de 32 x 32 píxeles. Por cada tile, el mapa guarda hasta cuatro gráficos (uno por capa), si el tile está bloqueado y cuál es su trigger. Además, del lado del servidor guarda si el tile tiene un traslado, un NPC o un objeto. Mapear consiste en completar esos datos tile por tile.

En el AO clásico (Alkon VB6) los mapas se editan con el World Editor y se guardan en archivos binarios. Servidores como [Dakara](https://github.com/DakaraOnline/dakara-server) (el port a C++ de AlejoLP) y [Alkon 13.x](https://github.com/Comunidad-Winter/Argentum-Online/tree/0.13.0) (Original, Visual Basic 6) siguen leyendo esos mismos archivos, pero el cliente de [Argentum Online Web](https://github.com/horacioMartinez/dakara-client) usa una versión en JSON de cada mapa. El servidor sólo le indica al cliente a qué mapa entró el personaje, y el cliente carga ese JSON de sus propios archivos.

## 1) Los archivos de un mapa

Cada mapa son tres archivos en el servidor y uno en el cliente. Para el mapa 1 (Ciudad de Ullathorpe):

| Archivo      | Lo lee          | Contenido                                               |
| ------------ | --------------- | ------------------------------------------------------- |
| `mapa1.map`  | Servidor        | Capas 1 a 4, bloqueos y triggers                        |
| `mapa1.inf`  | Servidor        | Traslados, NPCs y objetos                               |
| `mapa1.dat`  | Servidor        | Nombre, música, zona, terreno y otras opciones del mapa |
| `mapa1.json` | Cliente (AOWeb) | Capas 1 a 4, bloqueos, triggers 1 y 4, y si llueve      |

El cliente clásico (Alkon VB6) tiene su propia copia del `.map` en la carpeta MAPAS, y la usa para dibujar. En AOWeb ese lugar lo ocupa el JSON. El `.inf` y el `.dat` nunca llegan al cliente: los NPCs y los objetos le llegan en los paquetes que manda el servidor, y los traslados no le llegan nunca, porque es el servidor el que mueve al personaje cuando pisa uno.

Por lo tanto, un cambio en las capas o en los bloqueos se hace en el `.map` y hay que volver a convertirlo a JSON, mientras que un cambio en los NPCs, los objetos o los traslados se hace sólo en el `.inf`.

## 2) Las coordenadas

La X va de 1 a 100, de izquierda a derecha, y la Y de 1 a 100, de arriba hacia abajo. El tile 1, 1 es la esquina superior izquierda del mapa.

En el JSON los tiles están en `layers`, un array de 100 arrays de 100 tiles cada uno. El primer índice es la X y el segundo la Y, y los dos empiezan en 0. Es decir, el tile X, Y es `layers[X - 1][Y - 1]`, y cada uno de los 100 arrays es una columna del mapa, no una fila: `layers[26]` tiene los 100 tiles de la columna X 27, de arriba hacia abajo. Por ejemplo, el tile 27, 37 de Ullathorpe es `layers[26][36]`:

```json
{ "1": 5503, "4": 5591, "5": 1 }
```

![La entrada { "1": 5503, "4": 5591, "5": 1 } de mapa1.json, con una flecha desde cada campo hacia lo que guarda: el campo "1" es el Grh 5503 de la capa 1, un piso de madera de 32 x 32. El campo "4" es el Grh 5591 de la capa 4, el techo de la taberna, de 256 x 320. Los dos gráficos están en su tamaño real. El campo "5" es el trigger 1, bajo techo. A la derecha, la taberna de Thorkis en Ullathorpe con el tile 27, 37 marcado en blanco.](tile.webp?width=981&height=611)

Cada tile es un objeto con hasta seis campos:

| Campo | Contenido                                  |
| ----- | ------------------------------------------ |
| `"0"` | 1 si el tile está bloqueado                |
| `"1"` | Grh de la capa 1                           |
| `"2"` | Grh de la capa 2                           |
| `"3"` | Grh de la capa 3                           |
| `"4"` | Grh de la capa 4                           |
| `"5"` | Trigger, sólo si es 1 o 4 (ver el punto 6) |

Un campo sólo aparece si el tile tiene algo en él. Un tile sin bloqueo no tiene el campo `"0"`, uno sin gráfico en la capa 2 no tiene el campo `"2"`, y así con los demás. Por eso el tile 27, 37 tiene sólo tres campos: no está bloqueado y no tiene nada en las capas 2 y 3.

Un tile al aire libre usa otros campos. Por ejemplo, el tile 82, 44 de Lindos, donde la baranda de un puente pasa sobre la orilla del mar, es `layers[81][43]`:

```json
{ "0": 1, "1": 1507, "2": 7361, "3": 12402 }
```

Es decir: está bloqueado, tiene agua en la capa 1, el borde de la costa en la capa 2 y la baranda del puente en la capa 3. El bloqueo impide que un personaje que cruza el puente camine sobre la baranda. No tiene trigger ni nada en la capa 4.

![La entrada { "0": 1, "1": 1507, "2": 7361, "3": 12402 } de mapa62.json, con una flecha desde cada campo hacia lo que guarda: el campo "0" indica que el tile está bloqueado, el "1" es el Grh 1507 de la capa 1, una animación de agua, el "2" es el Grh 7361 de la capa 2, el borde de la costa, y el "3" es el Grh 12402 de la capa 3, la baranda del puente. A la derecha, el puente de Lindos con el tile 82, 44 marcado en blanco.](tile-puente.webp?width=1050&height=516)

Los números de las capas son ids de `graficos.json`, los mismos Grhs del [Manual de Indexación](/tutorial/indexacion).

## 3) Las capas

| Capa | Se dibuja                                        | Se usa para                                                                                          |
| ---- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| 1    | Primero, debajo de todo                          | El suelo: pasto, tierra, agua y pisos, y las paredes hechas con muchos gráficos de 32 x 32           |
| 2    | Sobre la capa 1, debajo de los personajes        | Costas, caminos y bordes entre dos tipos de suelo                                                    |
| 3    | Junto con los personajes, los NPCs y los objetos | Árboles decorativos, paredes de un solo gráfico más grande que un tile, barandas, plantas y carteles |
| 4    | Último, por encima de todo                       | Techos, que se ocultan cuando el personaje entra (ver el punto 6)                                    |

En el `.map`, el Grh de la capa 1 se guarda en todos los tiles, mientras que los de las capas 2, 3 y 4 sólo se guardan en los tiles que los tienen (ver el punto 9). Por eso todos los tiles tienen un gráfico en la capa 1.

La capa 3 se ordena por la Y de cada tile: lo que está más abajo en el mapa tapa a lo que está más arriba, y a igual Y, lo que está más a la izquierda tapa a lo de la derecha. Un objeto queda debajo de un personaje parado en su mismo tile. Es decir, las capas 1 y 2 siempre quedan por debajo del personaje, la 4 siempre por encima, y la 3 depende de la posición de cada uno.

![Cuatro vistas de la misma porción de la Ciudad de Nemahuak (mapa 286), de los tiles 54, 13 al 64, 23, con un personaje parado en el camino, en el tile 55, 19. Con la capa 1 se ven el agua, el pasto y el piso y las paredes de un edificio. Con la capa 2 aparecen la costa y el camino empedrado. Con la capa 3 y los objetos del .inf aparecen los muebles del edificio: una estatua, dos calderos, cuadros y una mesa. Con la capa 4 aparece el techo, que tapa todo el edificio.](capas.webp?width=786&height=878)

El cliente dibuja cada gráfico centrado horizontalmente sobre su tile, y con su borde de abajo a la misma altura que el borde de abajo del tile. Por lo tanto, un gráfico de más de 32 x 32 sale de un solo tile y se extiende hacia arriba y hacia los costados, nunca hacia abajo.

Por ejemplo, la taberna de Thorkis en Ullathorpe se arma con sólo tres tiles con gráficos grandes, los tres en la columna 27:

| Tile   | Capa | Grh  | Medidas   | Contenido       |
| ------ | ---- | ---- | --------- | --------------- |
| 27, 33 | 3    | 5590 | 256 x 96  | Pared trasera   |
| 27, 37 | 4    | 5591 | 256 x 320 | Techo           |
| 27, 38 | 3    | 5589 | 256 x 160 | Pared delantera |

El techo mide 256 píxeles de ancho, así que sobresale (256 - 32) / 2 = 112 píxeles, tres tiles y medio, a cada lado del tile 27. Mide 320 de alto, es decir, 10 tiles, así que cubre desde la mitad del tile 23 hasta la mitad del 31, y desde la fila 28 hasta la 37. La parte de arriba de esa imagen es transparente, salvo la chimenea, así que el techo que se ve empieza más abajo. El resto de los tiles de la taberna sólo tienen el piso en la capa 1.

![A la izquierda, la taberna de Thorkis en Ullathorpe con los tres gráficos grandes marcados: el Grh 5590 de 256 x 96 sale del tile 27, 33, el Grh 5591 de 256 x 320 sale del tile 27, 37 y el Grh 5589 de 256 x 160 sale del tile 27, 38. Cada recuadro punteado muestra el área que cubre el gráfico y el cuadrado lleno, el tile del que sale. El recuadro del techo sube más allá del techo visible porque la parte de arriba del Grh es transparente, salvo la chimenea. A la derecha, la misma taberna sin la capa 4, con una grilla de tiles, un cuadrado rojo en cada tile bloqueado, cada tile con trigger 1 sombreado en verde y con el número 1, y los dos tiles de la puerta, el 28, 38 y el 29, 38, rodeados por una línea punteada blanca.](taberna.webp?width=850&height=686)

AOWeb decide qué gráficos de las capas 2, 3 y 4 dibujar mirando los tiles visibles más 1 tile hacia el norte, 7 hacia el sur y 4 hacia el este y el oeste. Un gráfico cuyo tile está más lejos no se dibuja aunque una parte de él entre en la pantalla. Es decir, los gráficos de hasta 256 píxeles de alto (8 tiles) y 288 de ancho (9 tiles) siempre se ven completos, y los más grandes pueden aparecer de golpe en el borde de la pantalla. La capa 1 revisa sólo 1 tile extra en cada dirección, así que conviene que sus gráficos sean de 32 x 32.

El juego reconoce el agua por el Grh de la capa 1. Un tile es agua si su capa 1 está entre los Grhs 1505 y 1520, 5665 y 5680, o 13547 y 13562, y su capa 2 está vacía. Un tile de costa, con la arena en la capa 2, ya no cuenta como agua. Si se usa otro gráfico de agua, el servidor lo trata como tierra: no se puede navegar, pescar ni llenar botellas en él.

## 4) Bloqueos

Un tile bloqueado no lo puede pisar ningún personaje ni NPC. En el `.map` es el primer bit del byte de flags de cada tile (ver el punto 9), y en el JSON es el campo `"0"`.

El bloqueo no depende del gráfico: una pared sin bloqueo se puede atravesar, y un tile de pasto bloqueado no se puede pisar. En la taberna de Thorkis están bloqueadas las paredes y los muebles, y el resto del piso queda libre.

Las puertas son objetos del `.inf` (ver el punto 7) y ocupan dos tiles: el del objeto y el que está a su izquierda. Cuando un personaje cierra una puerta, el servidor bloquea los dos tiles, y cuando la abre, los desbloquea, y en ambos casos le avisa al cliente. La puerta de la taberna de Thorkis es el objeto 7 (Puerta de madera abierta) en el tile 29, 38, así que también ocupa el 28, 38, y los dos tiles están libres. Al poner una puerta cerrada, como el objeto 8, hay que bloquear también esos dos tiles. El servidor toma el bloqueo del `.map` al cargar el mapa, no del estado de la puerta.

## 5) Bordes y traslados

El servidor no deja que un personaje se pare en un tile con X menor a 9 o mayor a 92, ni con Y menor a 7 o mayor a 94. Esos márgenes de 8 tiles en X y 6 en Y son la mitad de la pantalla del cliente clásico (Alkon VB6), que muestra 17 x 13 tiles. Por eso, aunque el personaje esté parado en el último tile permitido, la pantalla nunca muestra nada fuera del mapa.

Los tiles del borde no se pisan, pero se dibujan. Hay que completarlos con el mismo terreno que el resto del mapa. En Ullathorpe, además, están todos bloqueados. Son 2608: los 10.000 tiles del mapa menos los 84 x 88 = 7392 del área permitida.

Un traslado es un tile del `.inf` que guarda un mapa, una X y una Y. Cuando un personaje lo pisa, el servidor lo manda a esa posición. Los traslados no se ven en el juego, y en el World Editor se marcan con el Grh 3, un tile rojo con la palabra EXIT. Para pasar de un mapa a otro caminando, se pone una fila de traslados en el último tile permitido de cada borde. En Ullathorpe son estos:

| Borde | Tiles              | Destino                              |
| ----- | ------------------ | ------------------------------------ |
| Norte | Y 7, X de 9 a 92   | Mapa 5 (Bosque norte), misma X, Y 93 |
| Sur   | Y 94, X de 9 a 92  | Mapa 2 (Bosque sur), misma X, Y 8    |
| Oeste | X 9, Y de 11 a 90  | Mapa 8 (Bosque oeste), X 91, misma Y |
| Este  | X 92, Y de 11 a 90 | Mapa 11 (Bosque este), X 10, misma Y |

Las esquinas (X 9 o 92 con Y de 8 a 10 o de 91 a 93) llevan al mapa del costado correspondiente.

El destino nunca es el tile del borde del otro mapa, sino el que está al lado. El borde sur del mapa 5 está en la Y 94 y lleva a la Y 8 de Ullathorpe, y el borde norte de Ullathorpe está en la Y 7 y lleva a la Y 93 del mapa 5. Si el destino fuera la Y 94 del mapa 5, el personaje caería sobre otro traslado y volvería a Ullathorpe.

![El mapa 1 completo, Ciudad de Ullathorpe. Una línea blanca rodea el área donde puede pararse un personaje, de X 9 a 92 y de Y 7 a 94, y fuera de ella el borde está oscurecido. Todos los traslados están pintados de rojo, como el tile EXIT del World Editor: la fila de cada borde, que lleva al mapa 5 al norte, al mapa 2 al sur, al mapa 8 al oeste y al mapa 11 al este, y los traslados dentro de la ciudad. Al lado de cada borde figura el mapa al que lleva.](bordes.webp?width=996&height=957)

Un traslado también puede estar dentro del mapa. En Ullathorpe, los tiles 32, 53 a 34, 53 llevan al tile 46, 8 del mapa 40 (Catacumbas Ullathorpe-Nix). Si sobre el traslado hay un objeto de tipo teleport con un `Radio` mayor a 0, el servidor no usa la posición exacta, sino una al azar dentro de ese radio, y evita caer sobre otro traslado. Así, quien usa el teleport no aparece siempre en el mismo tile, y nadie puede quedarse campeando la salida. Sin un objeto encima, el personaje desaparece al pisar un tile que se ve igual a los demás.

## 6) Triggers

El trigger es un número que cambia las reglas del juego en un tile. Un tile no puede tener más de un trigger. Estos son todos los triggers que reconoce el servidor:

| Trigger | Nombre                              | Efecto                                                                                                                                                                                                   |
| ------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0       | Nada                                | Ninguno                                                                                                                                                                                                  |
| 1       | Desactiva capa 4                    | Bajo techo. Oculta el techo, la lluvia no quita energía, no se puede pescar y los NPCs no respawnean ahí                                                                                                 |
| 2       | Desactiva capa 4 y AntiRespawn NPCs | La lluvia no quita energía y los NPCs no respawnean ahí                                                                                                                                                  |
| 3       | Posición ilegal para NPCs           | Ningún NPC puede pisarlo, salvo las mascotas                                                                                                                                                             |
| 4       | Desactiva capa 4 y No Combate       | Zona segura bajo techo. Oculta el techo y la lluvia no quita energía, como el 1, pero además no se puede atacar ni robar desde ese tile o hacia él. Sí se puede pescar, y los NPCs pueden respawnear ahí |
| 5       | Anti Piquete                        | Mientras un personaje vivo esté parado ahí, el servidor le avisa por consola que está trabando la circulación                                                                                            |
| 6       | Zona Pelea                          | Si los dos personajes están en un trigger 6, pelean sin volverse criminales ni perder los ítems. Si sólo uno está, no pueden pelear. Se usa para los plantes                                             |
| 7       | Auto resu                           | Resucita al personaje muerto que lo pisa                                                                                                                                                                 |

El trigger 7 no se pone a mano: cuando aparece un NPC resucitador, el servidor lo escribe en un cuadrado de 9 x 9 tiles a su alrededor. Como un tile no puede tener más de un trigger, reemplaza al que hubiera ahí.

El JSON del cliente sólo conserva los triggers 1 y 4, porque son los únicos que el cliente necesita. El cliente clásico (Alkon VB6) ocultaba el techo con los triggers 1, 2 y 4, pero el [traductor de mapas](https://github.com/horacioMartinez/dakara-client/tree/master/tools/misc/traductor%20de%20indices%20y%20mapas) descarta el 2 (ver el punto 9). Por lo tanto, en AOWeb las casas con trigger 2 en el piso no ocultan el techo. En los mapas que trae el servidor son 1474 tiles.

El cliente clásico oculta todas las capas 4 de la pantalla a la vez. AOWeb oculta sólo el techo de la casa donde está el personaje. Para eso, al cargar el mapa agrupa los tiles con trigger 1 o 4 que se tocan por un costado, y cada grupo es una casa. Cada tile de la capa 4 que tiene trigger pertenece a la casa de ese tile, y un tile de la capa 4 sin trigger, como un alero, pertenece a la casa más cercana a 3 tiles o menos. Cuando el personaje pisa un tile con trigger 1 o 4, los techos de esa casa pasan a ser transparentes en 800 ms, y cuando sale vuelven a aparecer en el mismo tiempo.

Dos casas cuyos pisos con trigger se tocan quedan como una sola, y al entrar a una se ocultan los techos de las dos. Para que sean casas distintas, tiene que haber al menos un tile sin trigger entre ellas, por ejemplo la pared. Un alero a más de 3 tiles del piso con trigger no pertenece a ninguna casa y no se oculta nunca.

![Un personaje camina desde afuera de la taberna de Thorkis, en el tile 29, 41, hacia adentro. Cada tile con trigger 1 muestra el número 1. Al pisar el tile 29, 38, que tiene trigger 1, el techo (Grh 5591) empieza a desvanecerse y en 800 ms queda transparente, mostrando el interior. Después el personaje sale y el techo vuelve a aparecer. Debajo, un texto indica el tile del personaje y su trigger.](techo.webp?width=472&height=585)

## 7) NPCs y objetos

El `.inf` guarda el NPC y el objeto de cada tile, con la cantidad del objeto. Ambos son los mismos números del `NPCs.dat` y del `Obj.dat`.

Si el NPC tiene `PosOrig=1` en el `NPCs.dat`, cuando muere respawnea en el mismo tile. Si no, respawnea en un tile al azar del mapa, que no puede tener trigger 1, 2 o 3.

Los árboles que se pueden talar no son gráficos de la capa 3 sino objetos de tipo 4 (`ObjType=4`). En Ullathorpe hay 73 copias del objeto 147 (Árbol), que usa el Grh 7001 de 256 x 256. Un árbol puesto en la capa 3 se ve igual, pero es decoración y no se puede talar. Lo mismo pasa con las puertas (`ObjType=6`), que sólo se abren si son objetos, y con los muebles, como las mesas y las sillas de la taberna de Thorkis.

Como el cliente recibe los objetos del servidor, en el JSON no aparecen. Para ver los árboles y las puertas de un mapa, el servidor tiene que haberlo cargado.

## 8) El .dat del mapa

Las opciones generales de cada mapa están en un archivo de texto. El de Ullathorpe es:

```ini
[MAPA1]
Name=Ciudad de Ullathorpe
MusicNum=4
MagiaSinefecto=0
InviSinEfecto=0
ResuSinEfecto=0
NoEncriptarMP=0
Terreno=BOSQUE
Zona=CIUDAD
Restringir=No
BackUp= 1
Pk=1
```

| Campo                                              | Significado                                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Name`                                             | El nombre del mapa                                                                                                                                      |
| `MusicNum`                                         | El número de la música                                                                                                                                  |
| `MagiaSinEfecto`, `InviSinEfecto`, `ResuSinEfecto` | En 1 impiden usar magia, invisibilidad o resucitar en el mapa                                                                                           |
| `OcultarSinEfecto`, `InvocarSinEfecto`             | En 1 impiden ocultarse o invocar mascotas                                                                                                               |
| `Terreno`                                          | `BOSQUE`, `NIEVE`, `DESIERTO`, `CIUDAD`, `CAMPO` o `DUNGEON`. Cualquier otro valor, incluso dejarlo vacío, hace que el servidor no pueda cargar el mapa |
| `Zona`                                             | Con `DUNGEON` la lluvia no afecta a los personajes del mapa                                                                                             |
| `Restringir`                                       | `NEWBIE`, `ARMADA`, `CAOS` o `FACCION` limitan quién puede entrar. Con cualquier otro valor, como `No`, entra cualquiera                                |
| `BackUp`                                           | En 1, el servidor guarda el estado del mapa (objetos tirados, puertas, etc.) en la carpeta WorldBackup cuando hace un backup del mundo                  |
| `Pk`                                               | En 1 el mapa es seguro y no se puede atacar a otros personajes. En 0 se puede. El nombre engaña: `Pk=1` significa que no hay PK                         |
| `OnDeathGoTo`                                      | Opcional, con el formato `mapa-X-Y`. Si un mapa lo tiene, los personajes muertos no pueden entrar a él                                                  |

## 9) Del .map al JSON

El [traductor de mapas](https://github.com/horacioMartinez/dakara-client/tree/master/tools/misc/traductor%20de%20indices%20y%20mapas) convierte los mapas clásicos (Alkon VB6) al formato de AOWeb. Es un script de Python 2, [`conversor_mapas.py`](https://github.com/horacioMartinez/dakara-client/blob/master/tools/misc/traductor%20de%20indices%20y%20mapas/mapas/conversor_mapas.py), que lee los `.map` de su carpeta y genera un `mapaN.json` por cada uno.

Primero saltea la cabecera del `.map`, que ocupa 273 bytes: 2 de la versión del mapa, 255 de una descripción, 4 de un CRC, 4 de un número fijo y 8 de cuatro enteros sin uso.

Después recorre los 10.000 tiles en el orden en que el World Editor los guarda: fila por fila, con la Y de 1 a 100 y, dentro de cada fila, la X de 1 a 100. De cada tile lee un byte de flags y, según ese byte, los demás valores. Cada valor ocupa 2 bytes, con el byte menos significativo primero.

Por último descarta los triggers que no son 1 ni 4, y escribe `layers[X][Y]` sólo con los campos que el tile tiene.

Los bits del byte de flags son:

| Bit | Valor | Si está prendido          |
| --- | ----- | ------------------------- |
| 1   | 1     | El tile está bloqueado    |
| 2   | 2     | Sigue el Grh de la capa 2 |
| 3   | 4     | Sigue el Grh de la capa 3 |
| 4   | 8     | Sigue el Grh de la capa 4 |
| 5   | 16    | Sigue el trigger          |

El Grh de la capa 1 siempre está, sin importar los flags. Por ejemplo, en el `mapa1.map` el tile 27, 37 ocupa 7 bytes:

```
18 7F 15 D7 15 01 00
```

Es decir: flags `18` (24 en decimal, que es 8 + 16, capa 4 y trigger), capa 1 `7F 15` (5503), capa 4 `D7 15` (5591) y trigger `01 00` (1). Y en el JSON queda `{ "1": 5503, "4": 5591, "5": 1 }`.

El tile 27, 33, la pared trasera, es `15 92 17 D6 15 01 00`: flags 21 (1 + 4 + 16, bloqueado, capa 3 y trigger), capa 1 6034, capa 3 5590 y trigger 1. En el JSON, `{ "0": 1, "1": 6034, "3": 5590, "5": 1 }`.

El campo `outdoor` sale de otro archivo, el `FK.ind` del cliente clásico (Alkon VB6), que tiene un byte por mapa que indica si llueve. El script [`lluvia_extra_data_generator.py`](https://github.com/horacioMartinez/dakara-client/blob/master/tools/misc/traductor%20de%20indices%20y%20mapas/mapas/extra_data_generator/lluvia_extra_data_generator.py) lo convierte en una lista (`extra_data`) que el traductor agrega al principio de cada JSON. Con `"outdoor": 1` el cliente dibuja la lluvia y la hace sonar en ese mapa, y con 0 no. De los 312 mapas que trae el cliente, 86 tienen `"outdoor": 0`.

En `conversor_mapas.py`, las dos líneas que escriben la apertura del objeto y el campo `outdoor` están comentadas, y sin ellas el archivo que genera empieza con una coma y no es un JSON válido. Antes de ejecutarlo hay que descomentarlas.

El `.inf` y el `.dat` no se convierten, porque los sigue leyendo el servidor tal como están. La equivalencia completa es la siguiente:

| Clásico (Alkon VB6)               | JSON (AOWeb)                |
| --------------------------------- | --------------------------- |
| Bit 1 de los flags (bloqueado)    | `"0": 1`                    |
| Capas 1 a 4                       | `"1"` a `"4"`               |
| Trigger 1 o 4                     | `"5"`                       |
| Triggers 2, 3, 5, 6 y 7           | No pasan                    |
| Byte de lluvia del `FK.ind`       | `"outdoor"`                 |
| `.inf` (traslados, NPCs, objetos) | No pasa, lo lee el servidor |
| `.dat`                            | No pasa, lo lee el servidor |
