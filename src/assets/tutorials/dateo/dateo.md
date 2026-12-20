# Manual de Dateo

Los dats son archivos de texto que el servidor lee al iniciar. Definen las propiedades y el comportamiento de objetos, NPCs y hechizos, además de otros datos del juego, como qué se puede fabricar o el balance entre clases y razas.

A diferencia de los índices y los mapas, los dats no tienen una versión en JSON. Servidores como [Dakara](https://github.com/DakaraOnline/dakara-server) (el port a C++ de AlejoLP) y [Alkon 13.x](https://github.com/Comunidad-Winter/Argentum-Online/tree/0.13.0) (Original, Visual Basic 6) leen los mismos archivos de la carpeta `Dat`, y el cliente de [Argentum Online Web](https://github.com/horacioMartinez/dakara-client) no tiene ninguna copia de ellos. El nombre de un objeto, su Grh y su precio le llegan al cliente en los paquetes que manda el servidor.

## 1) Los archivos dat

El servidor usa principalmente estos:

| Archivo                | Contenido                                                                    |
| ---------------------- | ---------------------------------------------------------------------------- |
| `Obj.dat`              | Todos los objetos: armas, armaduras, pociones, puertas, árboles, etc.        |
| `NPCs.dat`             | Todos los NPCs: comerciantes, guardias, criaturas hostiles, etc.             |
| `Hechizos.dat`         | Todos los hechizos                                                           |
| `ArmasHerrero.dat`     | Las armas que se pueden fabricar con Herrería                                |
| `ArmadurasHerrero.dat` | Las armaduras, escudos, cascos y anillos que se pueden fabricar con Herrería |
| `ObjCarpintero.dat`    | Los objetos que se pueden fabricar con Carpintería                           |
| `Balance.dat`          | Modificadores de clase y raza, vida por nivel y recompensas faccionarias     |

## 2) El formato INI

Cada dat es un archivo INI: una sección entre corchetes por entrada y una línea `Clave=Valor` por campo. El servidor ignora las mayúsculas, así que `MinHit`, `MINHIT` y `minhit` son el mismo campo, y `[OBJ38]` es lo mismo que `[obj38]`.

Las líneas que empiezan con `'` o `#` son comentarios. Un comentario después de un valor, en cambio, no se borra. En un campo numérico no importa, porque el servidor lee el número y descarta el resto: `Drop1=12-15 'Oro` vale 12-15. En un campo de texto queda como parte del texto, así que `Name=Daga 'nueva` le pone a la daga el nombre "Daga 'nueva".

La clave va pegada al `=`. Con `Name =Daga` la clave es "Name " (con un espacio), que no existe, y el objeto queda sin nombre. Si un campo se repite en la misma sección, vale el último.

Un campo numérico tiene que empezar con un número. Con `MinDef=x`, como en algunos manuales viejos, el servidor no puede convertir el valor y se cierra al iniciar con el error `Invalid Format: x`. Un campo vacío o que no está vale 0.

Cada archivo empieza con una sección `[INIT]` que indica el número más alto, no la cantidad de entradas. `Obj.dat` tiene `NumOBJs=1125` y 1122 objetos, porque faltan el 237, el 702 y el 704. Un número que falta no es un error, pero un objeto con un número mayor que `NumOBJs` no se carga.

| Archivo                | Campo de `[INIT]` | Secciones                     |
| ---------------------- | ----------------- | ----------------------------- |
| `Obj.dat`              | `NumOBJs`         | `[OBJ1]` a `[OBJn]`           |
| `NPCs.dat`             | `NumNPCs`         | `[NPC1]` a `[NPCn]`           |
| `Hechizos.dat`         | `NumeroHechizos`  | `[HECHIZO1]` a `[HECHIZOn]`   |
| `ArmasHerrero.dat`     | `NumArmas`        | `[Arma1]` a `[Arman]`         |
| `ArmadurasHerrero.dat` | `NumArmaduras`    | `[Armadura1]` a `[Armaduran]` |
| `ObjCarpintero.dat`    | `NumObjs`         | `[Obj1]` a `[Objn]`           |

Los dats se guardan en Windows-1252 (Latin-1), con un byte por letra. El cliente web lee cada byte de los textos que le manda el servidor como un carácter Latin-1. Si el archivo se guarda en UTF-8, la "ó" ocupa dos bytes y el juego muestra "PociÃ³n Roja" en lugar de "Poción Roja". Antes de guardar hay que revisar la codificación que usa el editor.

Los nombres de los campos no llevan eñe. El campo que hace que un arma apuñale es `Apunala`, no `Apuñala`. Al iniciar, el servidor verifica que la Daga (Newbie), el objeto 460, apuñale, y si no, se cierra con el error `La daga newbie no apuniala, VERIFICAR QUE EL OBJ.DAT *NO* TENGA ENIES`.

## 3) Los números que conectan los archivos

Una entrada de un dat casi nunca está sola. Varios de sus campos son números que apuntan a una entrada de otro dat o de los índices del cliente:

| Archivo                  | Campo                   | Apunta a                                          |
| ------------------------ | ----------------------- | ------------------------------------------------- |
| `Obj.dat`                | `GrhIndex`              | Un Grh de `graficos.json`                         |
| `Obj.dat`                | `Anim` de un arma       | Una entrada de `armas.json`                       |
| `Obj.dat`                | `RazaEnanaAnim`         | Una entrada de `armas.json`                       |
| `Obj.dat`                | `Anim` de un escudo     | Una entrada de `escudos.json`                     |
| `Obj.dat`                | `Anim` de un casco      | Una entrada de `cascos.json`                      |
| `Obj.dat`                | `NumRopaje`             | Una entrada de `cuerpos.json`                     |
| `Obj.dat`                | `HechizoIndex`          | Un `[HECHIZOn]` de `Hechizos.dat`                 |
| `NPCs.dat`               | `Body` y `Head`         | Una entrada de `cuerpos.json` y de `cabezas.json` |
| `NPCs.dat`               | `Obj1`, `Drop1`, etc.   | Un `[OBJn]` de `Obj.dat`                          |
| `NPCs.dat`               | `Sp1`, `Sp2`, etc.      | Un `[HECHIZOn]` de `Hechizos.dat`                 |
| `NPCs.dat`               | `Snd1`, `Snd2` y `Snd3` | Un sonido del cliente                             |
| `Hechizos.dat`           | `FXgrh`                 | Una entrada de `fxs.json`                         |
| `Hechizos.dat`           | `WAV`                   | Un sonido del cliente                             |
| `Hechizos.dat`           | `NumNpc`                | Un `[NPCn]` de `NPCs.dat`                         |
| `ArmasHerrero.dat`, etc. | `Index`                 | Un `[OBJn]` de `Obj.dat`                          |

Los sonidos son archivos de la carpeta `audio/sonidos` del cliente, con el número como nombre: `Snd3=142` es `142.mp3`.

Por ejemplo, el Goblin (`[NPC505]`) usa los tres tipos de referencia. `Body=14` es el cuerpo 14 de `cuerpos.json`, `Snd3=142` es el sonido que hace al morir, y `Drop3=15-1` es una Daga, el `[OBJ15]` de `Obj.dat`, que a su vez tiene `GrhIndex=510`, el Grh 510 de `graficos.json`:

![A la izquierda, algunas líneas de la entrada [NPC505] de NPCs.dat, el Goblin, con tres valores marcados. Body=14 lleva a la entrada 14 de cuerpos.json, que a su vez lleva al Goblin caminando hacia abajo. Drop3=15-1 lleva a la entrada [OBJ15] de Obj.dat, la Daga, y su GrhIndex=510 lleva al Grh 510 de graficos.json, la daga del inventario. Snd3=142 lleva al archivo 142.mp3 de la carpeta audio/sonidos del cliente, que suena cuando muere el Goblin. Cada archivo indica si es del servidor o del cliente.](relaciones.webp?width=900&height=554)

El servidor no verifica que esos números existan en los índices, porque no los tiene. Un `GrhIndex` o un `Anim` equivocado no impide que el servidor arranque, y el error recién se ve en el juego. Por eso, un objeto nuevo con un gráfico nuevo se indexa primero (ver el [Manual de Indexación](/tutorial/indexacion)) y se datea después.

## 4) Los campos de un objeto

Por ejemplo, la Katana es el objeto 124 de `Obj.dat`:

```ini
[OBJ124]
Name=Katana
GrhIndex=562
ObjType=2
Agarrable=0
Anim=27
RazaEnanaAnim=54
MinHit=5
MaxHit=15
Valor=3010
Crucial=1
CP1=MAGO
CP2=DRUIDA
CP3=LADRON
CP4=BARDO
LingH=43
LingP=0
LingO=0
SkHerreria=55
```

El servidor lee estos campos en cualquier objeto, sin importar su tipo:

| Campo                                      | Significado                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `Name`                                     | El nombre que se ve en el inventario y al hacer clic sobre el objeto en el piso                              |
| `GrhIndex`                                 | El Grh del objeto, en el inventario y en el piso                                                             |
| `ObjType`                                  | El tipo de objeto. Define qué pasa al usarlo y qué otros campos lee el servidor (ver el punto 5)             |
| `Valor`                                    | El precio en oro (ver el punto 13)                                                                           |
| `Crucial`                                  | En 1, un comerciante que lo vende lo repone apenas se agota (ver el punto 13)                                |
| `Agarrable`                                | En 1, el objeto no se puede agarrar del piso                                                                 |
| `Newbie`                                   | En 1, sólo lo pueden usar los personajes de nivel 12 o menor                                                 |
| `NoSeCae`                                  | En 1, el personaje no lo pierde al morir                                                                     |
| `NoSeTira`                                 | En 1, no se puede tirar al piso                                                                              |
| `NoRobable`                                | En 1, un ladrón no lo puede robar                                                                            |
| `NoComerciable`                            | En 1, no se le puede vender a un comerciante                                                                 |
| `Intransferible`                           | En 1, no se puede tirar, ni vender, ni robar, y no se pierde al morir                                        |
| `Upgrade`                                  | El objeto en el que se convierte al mejorarlo con Herrería o Carpintería                                     |
| `Log`                                      | En 1, el servidor registra en un log cada vez que se compra, se vende o un NPC lo dropea                     |
| `NoLog`                                    | En 1, el servidor no registra las compras y ventas de 1000 o más unidades, que registra en los demás objetos |
| `CP1`, `CP2`, etc.                         | Las clases que no lo pueden usar (ver el punto 8)                                                            |
| `Hombre` y `Mujer`                         | En 1, sólo lo puede usar un género (ver el punto 8)                                                          |
| `RazaEnana` y `RazaDrow`                   | En 1, sólo lo pueden usar algunas razas (ver el punto 8)                                                     |
| `Madera`, `MaderaElfica` y `SkCarpinteria` | Los materiales y el skill para fabricarlo con Carpintería (ver el punto 17)                                  |

Los demás campos dependen del tipo de objeto, y están en la tabla del punto 5. Un campo que no está en ninguna de las dos tablas no lo lee el servidor. Por ejemplo, el `Obj.dat` que trae el servidor tiene algunos objetos con `Respawn`, `CantItems`, `NroItems`, `MinHP` o `MinST`, y esos campos no tienen efecto.

`Agarrable` funciona al revés de lo que dice su nombre: el servidor deja agarrar el objeto si el campo es distinto de 1. En el `Obj.dat` lo tienen en 1 las puertas, los muebles, los carteles, los árboles, los teleports y los yacimientos, que son objetos del mapa (ver el punto 7 del [Manual de Mapeo](/tutorial/mapeo)).

## 5) Los tipos de objeto

El `ObjType` es el campo más importante, porque el servidor sólo lee los campos propios de cada tipo. Un `MinHit` en una armadura o un `TipoPocion` en un arma no tienen efecto. Estos son los tipos que reconoce el servidor:

| ObjType | Tipo                | Campos propios                                                                                                                                                                                                    |
| ------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | Comida              | `MinHam`                                                                                                                                                                                                          |
| 2       | Arma                | `Anim`, `RazaEnanaAnim`, `MinHit`, `MaxHit`, `Apunala`, `Acuchilla`, `Envenena`, `Proyectil`, `Municiones`, `StaffPower`, `StaffDamageBonus`, `Refuerzo`, `Real`, `Caos`, `LingH`, `LingP`, `LingO`, `SkHerreria` |
| 3       | Armadura            | `NumRopaje`, `MinDef`, `MaxDef`, `Real`, `Caos`, `LingH`, `LingP`, `LingO`, `SkHerreria`                                                                                                                          |
| 4       | Árbol               |                                                                                                                                                                                                                   |
| 5       | Oro                 |                                                                                                                                                                                                                   |
| 6       | Puerta              | `Abierta`, `Llave`, `Clave`, `IndexAbierta`, `IndexCerrada`, `IndexCerradaLlave`                                                                                                                                  |
| 7       | Contenedor          |                                                                                                                                                                                                                   |
| 8       | Cartel              | `Texto` y `VGrande`                                                                                                                                                                                               |
| 9       | Llave               | `Clave`                                                                                                                                                                                                           |
| 10      | Foro                | `ID`                                                                                                                                                                                                              |
| 11      | Poción              | `TipoPocion`, `MinModificador`, `MaxModificador`, `DuracionEfecto`                                                                                                                                                |
| 13      | Bebida              | `MinAgu`                                                                                                                                                                                                          |
| 14      | Leña                |                                                                                                                                                                                                                   |
| 15      | Fogata              |                                                                                                                                                                                                                   |
| 16      | Escudo              | `Anim`, `MinDef`, `MaxDef`, `Real`, `Caos`, `LingH`, `LingP`, `LingO`, `SkHerreria`                                                                                                                               |
| 17      | Casco               | `Anim`, `MinDef`, `MaxDef`, `DefensaMagicaMin`, `DefensaMagicaMax`, `Real`, `Caos`, `LingH`, `LingP`, `LingO`, `SkHerreria`                                                                                       |
| 18      | Anillo              | `DefensaMagicaMin`, `DefensaMagicaMax`, `Guante`, `MinHit`, `MaxHit`, `ImpideParalizar`, `ImpideInmobilizar`, `ImpideAturdir`, `ImpideCegar`, `LingH`, `LingP`, `LingO`, `SkHerreria`                             |
| 19      | Teleport            | `Radio` (ver el punto 5 del [Manual de Mapeo](/tutorial/mapeo))                                                                                                                                                   |
| 22      | Yacimiento          | `MineralIndex`                                                                                                                                                                                                    |
| 23      | Mineral             | `MinSkill` y `LingoteIndex`                                                                                                                                                                                       |
| 24      | Pergamino           | `HechizoIndex`                                                                                                                                                                                                    |
| 26      | Instrumento         | `SND1`, `SND2`, `SND3`, `Real`, `Caos`                                                                                                                                                                            |
| 27      | Yunque              |                                                                                                                                                                                                                   |
| 28      | Fragua              |                                                                                                                                                                                                                   |
| 31      | Barco               | `MinSkill`, `MinHit`, `MaxHit`                                                                                                                                                                                    |
| 32      | Flecha              | `MinHit`, `MaxHit`, `Envenena`, `Paraliza`                                                                                                                                                                        |
| 33      | Botella vacía       |                                                                                                                                                                                                                   |
| 34      | Botella llena       |                                                                                                                                                                                                                   |
| 36      | Árbol élfico        |                                                                                                                                                                                                                   |
| 37      | Mochila             | `MochilaType`                                                                                                                                                                                                     |
| 38      | Yacimiento de peces |                                                                                                                                                                                                                   |

## 6) Armas

Un arma se dibuja con la entrada de `armas.json` que indica su `Anim`. La Katana tiene `Anim=27`. Si el personaje es enano o gnomo y el arma tiene `RazaEnanaAnim`, se usa ese número en su lugar, que es la misma arma dibujada a la altura del cuerpo de esas razas. La Katana tiene `RazaEnanaAnim=54`.

`MinHit` y `MaxHit` son el daño mínimo y máximo del arma. El daño final de un golpe depende además de la clase (ver `Balance.dat`), la fuerza y el golpe del personaje, así que una Katana no pega de 5 a 15.

Otros campos de las armas son:

| Campo              | Significado                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Apunala`          | En 1, el arma puede apuñalar                                                                                                                            |
| `Acuchilla`        | En 1, si la usa un pirata, cada golpe tiene un 20% de probabilidad de acuchillar, que suma un 20% del daño                                              |
| `Refuerzo`         | El daño que suma cada golpe contra otros personajes                                                                                                     |
| `Envenena`         | En 1, el arma puede envenenar                                                                                                                           |
| `Proyectil`        | En 1, ataca a distancia                                                                                                                                 |
| `Municiones`       | En 1, necesita flechas equipadas (`ObjType=32`) y gasta una por tiro. Un arma con `Proyectil=1` y sin `Municiones` es arrojadiza, y se gasta ella misma |
| `StaffPower`       | El poder del báculo, que piden los hechizos con `NeedStaff` (ver el punto 14)                                                                           |
| `StaffDamageBonus` | El bonus de daño mágico del báculo (ver el punto 15)                                                                                                    |

## 7) Armaduras, escudos, cascos y anillos

Una armadura cambia el cuerpo del personaje por la entrada de `cuerpos.json` que indica su `NumRopaje`. `MinDef` y `MaxDef` son la defensa mínima y máxima.

El campo `RazaEnana` divide las armaduras en dos grupos. Con `RazaEnana=1` sólo la pueden usar los enanos y los gnomos, y sin él, sólo los humanos, los elfos y los elfos oscuros. Por eso la mayoría de las armaduras existe dos veces, una para cada grupo, con un cuerpo distinto. La Armadura de Placas Completa es el objeto 195, y su versión para enanos y gnomos es el 243:

| Campo       | `[OBJ195]`                  | `[OBJ243]`                        |
| ----------- | --------------------------- | --------------------------------- |
| `Name`      | Armadura de Placas Completa | Armadura de Placas Completa (E/G) |
| `GrhIndex`  | 605                         | 659                               |
| `NumRopaje` | 45                          | 54                                |
| `RazaEnana` | No está                     | 1                                 |
| `MinDef`    | 35                          | 35                                |
| `MaxDef`    | 40                          | 40                                |

![A la izquierda, la entrada [OBJ195] de Obj.dat, la Armadura de Placas Completa, con GrhIndex=605 y NumRopaje=45, y debajo el Grh 605 del inventario y una humana pelirroja que la tiene puesta, dibujada con el cuerpo 45. A la derecha, la entrada [OBJ243], la versión para enanos y gnomos, con GrhIndex=659, NumRopaje=54 y RazaEnana=1, y debajo el Grh 659 y un enano que la tiene puesta, dibujado con el cuerpo 54.](armaduras.webp?width=820&height=565)

Los escudos y los cascos funcionan igual que las armaduras, pero su `Anim` apunta a `escudos.json` y `cascos.json`, y el servidor no les revisa la raza. El Escudo de Tortuga (`[OBJ404]`) tiene `Anim=3` y el Casco de Hierro (`[OBJ132]`), `Anim=1`.

Los cascos y los anillos pueden tener `DefensaMagicaMin` y `DefensaMagicaMax`, que se restan al daño de los hechizos que recibe el personaje (ver el punto 15).

Un anillo con `Guante=1` es un guante de pelea: el personaje sin arma pega de 4 a 9, y el guante le suma su `MinHit` y su `MaxHit`. Un anillo con `ImpideParalizar=1`, `ImpideInmobilizar=1`, `ImpideAturdir=1` o `ImpideCegar=1` hace que no tengan efecto sobre el personaje los hechizos que paralizan, inmovilizan, aturden o ciegan.

## 8) Quién puede usar un objeto

`CP1`, `CP2`, etc. son las clases que no pueden usar el objeto. Las clases válidas son 12: `MAGO`, `CLERIGO`, `GUERRERO`, `ASESINO`, `LADRON`, `BARDO`, `DRUIDA`, `BANDIDO`, `PALADIN`, `CAZADOR`, `TRABAJADOR` y `PIRATA`, sin tildes. Con una clase que no está en la lista, el servidor se cierra al cargar el `Obj.dat`.

La lista de clases tiene que empezar en `CP1`. El servidor revisa las clases prohibidas sólo si el objeto tiene `CP1`, así que un objeto con `CP2=MAGO` y sin `CP1` lo puede usar un mago. Además, las revisa sólo al equipar armas, armaduras, escudos, cascos, anillos y flechas.

`Real=1` y `Caos=1` limitan el objeto a la Armada Real y a la Legión Oscura. `Mujer=1` y `Hombre=1` limitan una armadura a un género, y `RazaEnana` la limita a un grupo de razas, como se vio en el punto 7. Con `RazaDrow=1`, una armadura sólo la pueden usar los elfos oscuros.

## 9) Pociones, comida y pergaminos

Una poción (`ObjType=11`) tiene un `TipoPocion` que define su efecto, y la mayoría usa `MinModificador` y `MaxModificador`. Estos son los tipos que reconoce el servidor, con los valores que tienen en el `Obj.dat` las seis pociones que vende Lilith, la alquimista (ver el punto 13):

| Poción               | `TipoPocion` | `MinModificador` | `MaxModificador` | `DuracionEfecto` | Efecto                                  |
| -------------------- | ------------ | ---------------- | ---------------- | ---------------- | --------------------------------------- |
| Amarilla (`[OBJ36]`) | 1            | 3                | 5                | 1000             | +3 a +5 de agilidad durante 40 segundos |
| Verde (`[OBJ39]`)    | 2            | 2                | 6                | 1000             | +2 a +6 de fuerza durante 40 segundos   |
| Roja (`[OBJ38]`)     | 3            | 30               | 30               | No está          | +30 de vida                             |
| Azul (`[OBJ37]`)     | 4            | 12               | 20               | No está          | +12% a +20% del maná máximo             |
| Violeta (`[OBJ166]`) | 5            | No está          | No está          | No está          | Cura el envenenamiento                  |
| Negra (`[OBJ645]`)   | 6            | No está          | No está          | No está          | Mata al personaje                       |

El encabezado del `Obj.dat` sólo describe los tipos 1 a 5. El 6 es la Poción Negra, que mata a cualquier personaje que no sea GM.

`DuracionEfecto` se usa sólo en los tipos 1 y 2, y se cuenta en ciclos de 40 ms del servidor. La Poción Amarilla y la Verde tienen `DuracionEfecto=1000`, es decir, 1000 x 40 ms = 40 segundos. Al terminar el efecto, la fuerza y la agilidad vuelven a su valor original. Tomar otra poción mientras dura el efecto suma el modificador y vuelve a empezar la cuenta de 40 segundos, pero el atributo no puede pasar de 40 ni del doble de su valor original.

En el tipo 4, el modificador es un porcentaje del maná máximo, no una cantidad fija. Si una poción de maná tiene `MaxModificador=0`, repone el 4% del maná máximo más la mitad del nivel del personaje.

La comida (`ObjType=1`) suma `MinHam` puntos de hambre, y la bebida (`ObjType=13`) suma `MinAgu` puntos de sed. La Manzana Roja (`[OBJ1]`) tiene `MinHAM=10`.

Un pergamino (`ObjType=24`) enseña el hechizo que indica su `HechizoIndex`. El pergamino de Apocalipsis (`[OBJ532]`) tiene `HechizoIndex=25`, el `[HECHIZO25]` de `Hechizos.dat`. Al usarlo, el servidor agrega el hechizo en el primer lugar libre de los 35 que tiene cada personaje y quita el pergamino del inventario. Para eso, el personaje tiene que tener maná, no tener vacía la barra de hambre ni la de sed, y no conocer ya el hechizo.

## 10) Los campos de un NPC

Por ejemplo, el Goblin es el NPC 505 de `NPCs.dat`:

```ini
[NPC505]
Name=Goblin
NpcType=0
Head=0
Heading=3
Body=14
Movement=3
AguaValida=0
Attackable=1
ReSpawn=0
Hostile=1
Domable=1500
Alineacion=2
Comercia=0
GiveEXP=95
MinHP=110
MaxHP=110
MaxHIT=12
MinHIT=4
DEF=15
PoderAtaque=60
PoderEvasion=40
Snd3=142
BackUp=0
NROITEMS=5
Drop1=12-15 'Oro
Drop2=12-22 'Oro
Drop3=15-1 'Daga
Drop4=132-1 'Casco de Hierro
Drop5=39-10 'Pociones Verdes
```

Los campos de un NPC son:

| Campo                          | Significado                                                                                              |
| ------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `Name`                         | El nombre que se ve debajo del NPC                                                                       |
| `Desc`                         | El texto que dice el NPC al hacerle clic                                                                 |
| `NpcType`                      | El tipo de NPC (ver el punto 11)                                                                         |
| `Body` y `Head`                | El cuerpo y la cabeza. Las criaturas cuyo cuerpo ya incluye la cabeza usan `Head=0`                      |
| `Heading`                      | Hacia dónde mira al aparecer: 1 arriba, 2 derecha, 3 abajo y 4 izquierda                                 |
| `Movement`                     | Cómo se mueve y a quién ataca (ver el punto 11)                                                          |
| `Attackable`                   | En 1, se le puede pegar                                                                                  |
| `Hostile`                      | En 1, ataca a los personajes                                                                             |
| `MinHP` y `MaxHP`              | La vida con la que aparece y la vida máxima                                                              |
| `MinHIT` y `MaxHIT`            | El daño mínimo y máximo de cada golpe                                                                    |
| `DEF` y `DEFm`                 | La defensa contra golpes y la defensa contra hechizos                                                    |
| `PoderAtaque` y `PoderEvasion` | La probabilidad de acertar un golpe y de esquivarlo                                                      |
| `GiveEXP`                      | La experiencia que da al morir                                                                           |
| `Alineacion`                   | Qué reputación gana el personaje que lo mata. Con 0, el personaje gana reputación de asesino             |
| `Veneno`                       | En 1, cada golpe tiene un 29% de probabilidad de envenenar                                               |
| `Domable`                      | Los puntos necesarios para domarlo. En 0 no se puede domar                                               |
| `AguaValida`                   | En 1, puede moverse por el agua                                                                          |
| `TierraInvalida`               | En 1, no puede moverse por tierra. Lo usan las criaturas que sólo viven en el agua                       |
| `LanzaSpells`                  | La cantidad de hechizos que lanza, que se listan en `Sp1`, `Sp2`, etc.                                   |
| `Snd1`, `Snd2` y `Snd3`        | Los sonidos al atacar, al ser herido y al morir                                                          |
| `ReSpawn`                      | En 0, el NPC respawnea al morir. En 1, no                                                                |
| `PosOrig`                      | En 1, respawnea en el tile donde lo puso el mapa (ver el punto 7 del [Manual de Mapeo](/tutorial/mapeo)) |
| `BackUp`                       | En 1, el servidor guarda su estado cuando hace un backup del mundo                                       |
| `Drop1` a `Drop5`              | Los objetos que tira al morir (ver el punto 12)                                                          |
| `Comercia`, `TipoItems`, etc.  | El inventario de un comerciante (ver el punto 13)                                                        |

`ReSpawn` funciona al revés de lo que dice su nombre: el NPC respawnea cuando vale 0, y no respawnea cuando vale 1. El Jefe Orco tiene `ReSpawn=1`, así que, una vez muerto, no vuelve hasta que se reinicia el servidor. Un NPC que respawnea sin `PosOrig=1` aparece en un tile al azar del mapa.

Para domar un NPC, el carisma del personaje multiplicado por su skill en Domar tiene que llegar al valor de `Domable`, y aun así lo logra uno de cada cinco intentos. El Goblin tiene `Domable=1500`, así que un personaje con 18 de carisma necesita 84 en Domar (18 x 84 = 1512).

Un NPC lanza los hechizos que tiene en `Sp1`, `Sp2`, etc., y `LanzaSpells` indica cuántos son. Cada uno es un número de `Hechizos.dat` (ver el punto 14). Un NPC no gasta maná al lanzarlos. Además, el daño de sus hechizos es sólo el número al azar entre `MinHP` y `MaxHP`, sin el 3% por nivel que se suma cuando los lanza un personaje (ver el punto 15).

## 11) Tipos de NPC y movimiento

El `NpcType` le da al NPC una función especial. Los valores son:

| NpcType | Tipo                        | Función                                                                                                                                                                   |
| ------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0       | Común                       | Ninguna. Lo usan las criaturas, los comerciantes y los NPCs decorativos                                                                                                   |
| 1       | Resucitador                 | Al hacerle clic a 10 tiles o menos, resucita al personaje si está muerto y le llena la vida                                                                               |
| 2       | Guardia de la Armada Real   | Ataca a los criminales que tiene cerca                                                                                                                                    |
| 3       | Entrenador                  | Invoca las criaturas de entrenamiento que el personaje elige de su lista. La lista se escribe con `NroCriaturas`, y `CI1`, `CN1`, etc., el número y el nombre de cada NPC |
| 4       | Banquero                    | Abre la bóveda del personaje y le guarda el oro                                                                                                                           |
| 5       | Noble                       | Enlista a los personajes en una facción y les da sus recompensas. Con `Faccion=0` es de la Armada Real, y con otro valor, de la Legión Oscura                             |
| 6       | Dragón                      | La Espada Mata Dragones (`[OBJ402]`) lo mata de un golpe y se pierde al matarlo. Contra cualquier otro NPC, esa espada pega 1                                             |
| 7       | Timbero                     | Acepta apuestas de oro                                                                                                                                                    |
| 8       | Guardia de la Legión Oscura | Ataca a los ciudadanos que tiene cerca                                                                                                                                    |
| 9       | Resucitador de newbies      | Igual que el 1, pero sólo resucita y cura a los personajes de nivel 12 o menor                                                                                            |
| 10      | Pretoriano                  | Los NPCs del clan pretoriano. Al morir tiran todo su inventario y su `GiveGLD` (ver el punto 12)                                                                          |
| 11      | Gobernador                  | Hace que su ciudad, indicada en `Ciudad`, sea el hogar del personaje                                                                                                      |

Y los de `Movement`:

| Movement | Comportamiento                                                   |
| -------- | ---------------------------------------------------------------- |
| 1        | Quieto en su tile. Lo usan los comerciantes y los decorativos    |
| 2        | Camina al azar                                                   |
| 3        | Persigue y ataca a los personajes                                |
| 4        | Sólo ataca a quien lo ataca                                      |
| 5        | Persigue y ataca a los criminales. Lo usan los guardias          |
| 6        | No se mueve, pero les lanza sus hechizos a los personajes que ve |
| 8        | Sigue a su amo. Lo usan las mascotas                             |
| 9        | Ataca a otros NPCs                                               |
| 10       | Busca un camino hasta su objetivo                                |
| 20 a 24  | Pretorianos                                                      |

## 12) Los drops de un NPC

Los drops son los objetos que tira un NPC al morir. Se escriben en `Drop1` a `Drop5`, cada uno con el formato `objeto-cantidad`. Por ejemplo, los drops del Goblin son los siguientes:

```ini
Drop1=12-15 'Oro
Drop2=12-22 'Oro
Drop3=15-1 'Daga
Drop4=132-1 'Casco de Hierro
Drop5=39-10 'Pociones Verdes
```

El oro es el objeto 12, así que `Drop1=12-15` son 15 monedas de oro. El comentario después del `'` es sólo para quien lee el archivo. El nombre y el gráfico de cada drop salen de su entrada en el `Obj.dat`.

El NPC tira un solo drop, o ninguno. El servidor elige cuál con estas probabilidades:

| Drop    | Probabilidad |
| ------- | ------------ |
| Ninguno | 10%          |
| `Drop1` | 80%          |
| `Drop2` | 9%           |
| `Drop3` | 0,9%         |
| `Drop4` | 0,09%        |
| `Drop5` | 0,01%        |

Es decir, el servidor tira un número del 1 al 100. Del 11 al 90 sale el `Drop1`, y del 91 al 100 no sale nada. Del 1 al 10 pasa al `Drop2`, y desde ahí tiene un 10% de probabilidad de pasar a cada drop siguiente. Por lo tanto, el orden de los drops es el orden de su rareza, y lo más valioso va al final. Si el drop elegido está vacío, el NPC no tira nada.

![El Goblin de [NPC505] con sus cinco drops. Cada fila muestra la línea de NPCs.dat tal como está escrita, por ejemplo Drop1=12-15 'Oro, la entrada de Obj.dat a la que apunta con su Name y su GrhIndex, por ejemplo [OBJ12] con Name=Monedas de Oro y GrhIndex=511, el Grh del objeto con la cantidad, y una barra con la probabilidad: 80% para Drop1, 9% para Drop2, 0,9% para la Daga de Drop3, 0,09% para el Casco de Hierro de Drop4 y 0,01% para las 10 Pociones Verdes de Drop5. Una última fila gris indica el 10% en el que no tira nada.](drops.webp?width=940&height=557)

Para que un objeto salga casi siempre, se repite en los cinco drops. El Jefe Orco tiene la Llave Fuerte (`[OBJ183]`) en `Drop1` a `Drop5`, así que la tira el 90% de las veces.

`GiveGLD` y el inventario (`NROITEMS` y `Obj1`, `Obj2`, etc.) no son drops. Un NPC común no tira su inventario ni su `GiveGLD` al morir. Sólo los pretorianos los tiran, y además del drop. Por eso el Goblin tiene `NROITEMS=5` sin ningún `Obj`, y el campo no tiene efecto: el oro que tira sale de `Drop1` y `Drop2`.

## 13) Los NPCs comerciantes

Un comerciante es un NPC con `Comercia=1`. Su inventario se escribe con `NROITEMS`, la cantidad de objetos, y `Obj1`, `Obj2`, etc., cada uno con el formato `objeto-cantidad`. El de Lilith, la alquimista, es:

```ini
[NPC14] 'Vende Pociones
Name=Lilith
NpcType=0
Desc=Hola, tengo las mejores Pociones de la Alquimia.
Head=77
Heading=3
Body=200
Movement=1
Attackable=0
ReSpawn=0
Hostile=0
Domable=0
Comercia=1
TipoItems=11
NROITEMS=6
Obj1=36-1000 'Poción Amarilla
Obj2=37-1000 'Poción Azul
Obj3=38-1000 'Poción Roja
Obj4=39-1000 'Poción Verde
Obj5=166-1000 'Poción Violeta
Obj6=645-1000 'Poción Negra
BackUp=1
```

![A la izquierda, Lilith y su entrada [NPC14] de NPCs.dat, con Comercia=1, TipoItems=11, NROITEMS=6 y las líneas Obj1=36-1000 a Obj6=645-1000, cada una sombreada con un color distinto. A la derecha, la ventana COMERCIAR del cliente, sin ningún objeto seleccionado. En la grilla de la izquierda están los objetos que vende Lilith: las seis pociones, cada una con 1000 en la esquina y un borde del mismo color que su línea Obj: la Amarilla en amarillo, la Azul en azul, la Roja en rojo, la Verde en verde, la Violeta en violeta y la Negra en gris. La grilla de la derecha, el inventario del personaje, está oscurecida. Abajo, los botones Comprar y Vender y el campo de la cantidad.](lilith.webp?width=900&height=496)

`TipoItems` es el `ObjType` de los objetos que el comerciante les compra a los personajes. Lilith tiene `TipoItems=11`, así que sólo compra pociones. Con `TipoItems=1000` compra cualquier objeto. Ningún comerciante compra oro, ni objetos con `NoComerciable=1` o `Intransferible=1`.

Cuando se agota un objeto del inventario, el comerciante lo repone en el acto si el objeto tiene `Crucial=1` en el `Obj.dat`, con la cantidad que indica su línea `Obj`. Por eso las pociones de Lilith no se agotan nunca. Si no tiene `Crucial=1`, el objeto desaparece del inventario, y cuando se agotan todos, el comerciante repone el inventario completo, salvo que tenga `InvReSpawn=1`.

Los precios salen del `Valor` del objeto. Comprarle un objeto a un comerciante cuesta su `Valor`, y con 100 en Comerciar cuesta la mitad. Con menos de 100 no hay descuento, porque el servidor divide el skill por 100 sin decimales, y cualquier valor menor a 100 da 0. Venderle un objeto a un comerciante paga un tercio de su `Valor`, y los objetos con `Newbie=1` no se pagan.

Por ejemplo, la Katana tiene `Valor=3010`: cuesta 3010 monedas de oro, o 1505 con 100 en Comerciar, y un comerciante de armas la paga 1003.

## 14) Los campos de un hechizo

Por ejemplo, Apocalipsis es el hechizo 25 de `Hechizos.dat`. Estos son sus campos con algún valor:

```ini
[HECHIZO25]
Nombre=Apocalipsis
Desc=El ataque mágico más letal de estas tierras. Sólo aquellos avezados en el arte de la magia pueden aprender este temible hechizo. Su poder es fulminante y suele ser mortal para quien es víctima de él.
PalabrasMagicas=Rahma Nanarak O'al
HechizeroMsg=Has lanzado Apocalipsis sobre
TargetMsg=lanzó Apocalipsis sobre ti.
Tipo=1
WAV=27
FXgrh=13
Loops=0
MinSkill=100
ManaRequerido=1000
StaRequerido=131
Target=3
SubeHP=2
MinHP=85
MaxHP=100
StaffAffected=1
```

Las líneas que empiezan con `'` son comentarios, pero un `'` en medio de un valor no lo es. Por eso `PalabrasMagicas=Rahma Nanarak O'al` se lee completa.

| Campo             | Significado                                                                    |
| ----------------- | ------------------------------------------------------------------------------ |
| `Nombre` y `Desc` | El nombre y la descripción que se ven en la lista de hechizos                  |
| `PalabrasMagicas` | El texto que aparece sobre el personaje al lanzarlo                            |
| `HechizeroMsg`    | El mensaje que recibe quien lo lanza sobre otro                                |
| `TargetMsg`       | El mensaje que recibe el objetivo                                              |
| `PropioMsg`       | El mensaje que recibe quien se lo lanza a sí mismo                             |
| `Tipo`            | 1 modifica atributos, 2 modifica estados y 4 invoca NPCs                       |
| `Target`          | 1 sólo personajes, 2 sólo NPCs, 3 personajes y NPCs, y 4 un tile del terreno   |
| `WAV`             | El sonido al lanzarlo                                                          |
| `FXgrh`           | El FX que se dibuja sobre el objetivo, una entrada de `fxs.json`               |
| `Loops`           | Las repeticiones extra del FX. Con 0 se reproduce una vez, y con 2, tres veces |
| `MinSkill`        | El skill mínimo en Magia para lanzarlo                                         |
| `ManaRequerido`   | El maná que consume                                                            |
| `StaRequerido`    | La energía que consume                                                         |
| `NeedStaff`       | El `StaffPower` mínimo del báculo que necesita un mago para lanzarlo           |
| `StaffAffected`   | En 1, el daño del hechizo depende del báculo del mago                          |

Un hechizo de invocación tiene `Tipo=4`, `Target=4`, `Invoca=1`, el NPC en `NumNpc` y la cantidad en `Cant`. Los NPCs invocados siguen a quien los invocó como mascotas, hasta un máximo de 3 por personaje. No se puede invocar en un mapa seguro, en un tile con trigger 4 ni en un mapa con `InvocarSinEfecto=1`.

## 15) Atributos, estados y daño de un hechizo

Un hechizo de `Tipo=1` modifica un atributo del objetivo con tres campos: `SubeX`, `MinX` y `MaxX`. Con `SubeX=1` el atributo sube, y con `SubeX=2` baja. Apocalipsis tiene `SubeHP=2`, así que quita vida. Los atributos son:

| Campos                           | Atributo |
| -------------------------------- | -------- |
| `SubeHP`, `MinHP`, `MaxHP`       | Vida     |
| `SubeMana`, `MinMana`, `MaxMana` | Maná     |
| `SubeSta`, `MinSta`, `MaxSta`    | Energía  |
| `SubeHam`, `MinHam`, `MaxHam`    | Hambre   |
| `SubeSed`, `MinSed`, `MaxSed`    | Sed      |
| `SubeAG`, `MinAG`, `MaxAG`       | Agilidad |
| `SubeFU`, `MinFU`, `MaxFU`       | Fuerza   |
| `SubeCA`, `MinCA`, `MaxCA`       | Carisma  |

Un hechizo de `Tipo=2` cambia un estado del objetivo. Cada estado es un campo que se activa con 1: `Paraliza`, `Inmoviliza`, `RemoverParalisis`, `Envenena`, `CuraVeneno`, `Ceguera`, `Estupidez`, `RemoverEstupidez`, `Invisibilidad`, `Revivir` y `Mimetiza`.

El daño de un hechizo con `SubeHP=2` empieza con un número al azar entre `MinHP` y `MaxHP`, al que se le suma un 3% por cada nivel de quien lo lanza. Por ejemplo, un Apocalipsis lanzado por un personaje de nivel 40 hace de 85 a 100, más un 120%, es decir, de 187 a 220.

Después, si el hechizo tiene `StaffAffected=1` y quien lo lanza es un mago, el daño se multiplica por (70 + `StaffDamageBonus` del arma) / 100. Sin un arma equipada, queda en el 70%. Por último, si el objetivo es un NPC, se le resta su `DEFm`, y si es un personaje, se le resta un número al azar entre el `DefensaMagicaMin` y el `DefensaMagicaMax` de su casco y otro de su anillo.

![La entrada [HECHIZO25] de Hechizos.dat, Apocalipsis, con una flecha desde cada campo hacia lo que indica: FXgrh=13 lleva al FX 13 de fxs.json, la animación 259 de 21 frames, que se ve sobre un personaje. WAV=27 lleva al sonido audio/sonidos/27.mp3. SubeHP=2, MinHP=85 y MaxHP=100, encerrados juntos, llevan al cálculo del daño de un personaje de nivel 40: SubeHP=2 quita vida, y de 85 a 100, más un 120%, da de 187 a 220. A la izquierda, el pergamino de Apocalipsis, [OBJ532] de Obj.dat, con GrhIndex=609, ObjType=24 y HechizoIndex=25, unido a la sección [HECHIZO25].](apocalipsis.webp?width=900&height=613)

## 16) Herrería

Para que un objeto se pueda fabricar con Herrería, tiene que estar listado en `ArmasHerrero.dat` o `ArmadurasHerrero.dat`, y tener en el `Obj.dat` los lingotes y el skill que pide. La Katana es la entrada 17 de `ArmasHerrero.dat`:

```ini
[Arma17] ' Katana
Index=124
```

`Index` es el número del objeto en el `Obj.dat`, y el número de la sección es sólo su posición en la lista. Para agregar un objeto, se suma 1 al número de `[INIT]` (`NumArmas` o `NumArmaduras`) y se agrega una sección con ese número al final. Si el número de `[INIT]` no se actualiza, la sección nueva no se carga.

Los campos del `Obj.dat` que usa la herrería son `LingH`, `LingP` y `LingO`, los lingotes de hierro, plata y oro que consume, y `SkHerreria`, el skill necesario. La Katana pide 43 lingotes de hierro y 55 de skill.

El servidor divide el skill de Herrería del personaje por un modificador de clase antes de compararlo con `SkHerreria`. El modificador es 1 para el Trabajador y 4 para las demás clases. Es decir, un Trabajador necesita 55 en Herrería para fabricar la Katana, y cualquier otra clase necesitaría 220, así que no la puede fabricar.

Para fabricar con Herrería, el personaje equipa el Martillo de Herrero (`[OBJ389]`), lo usa y hace clic sobre un yunque (`ObjType=27`). El servidor recorre `ArmasHerrero.dat` y `ArmadurasHerrero.dat`, en el orden de sus secciones, y le manda al cliente sólo los objetos cuyo `SkHerreria` alcanza con el skill del personaje, ya dividido por el modificador de clase.

Por cada objeto, el cliente muestra una fila con su `GrhIndex`, los lingotes que pide (`LingH`, `LingP` y `LingO`) y un botón Construir. Las armas aparecen primero y las armaduras después. El servidor también manda el `Name`, pero la ventana no lo muestra, así que un objeto se reconoce sólo por su gráfico. Debajo de la lista, el campo Cantidad indica cuántos fabricar.

![A la izquierda, cinco entradas de ArmasHerrero.dat, de [Arma13] a [Arma17], cada una con su Index y, al lado, el SkHerreria que tiene ese objeto en Obj.dat: el Martillo de Guerra pide 30, la Cimitarra 59, la Espada Vikinga 70, el Hacha de Bárbaro 63 y la Katana 55. La Espada Vikinga y el Hacha de Bárbaro están atenuadas. Debajo, la entrada [OBJ124] de Obj.dat, la Katana, con GrhIndex=562, LingH=43, LingP=0, LingO=0 y SkHerreria=55. A la derecha, la ventana HERRERIA del cliente de un Trabajador con 60 en Herrería, con tres filas: el Martillo de Guerra, la Cimitarra y la Katana, cada una con su gráfico, el texto Require lingote hierro con los lingotes y un botón Construir. Cada entrada que aparece en la ventana está sombreada con un color, y su fila tiene un borde del mismo color: azul para el Martillo de Guerra, verde para la Cimitarra y amarillo para la Katana, que también comparte el color con su entrada de Obj.dat. Abajo, el campo Cantidad.](herreria.webp?width=960&height=614)

## 17) Carpintería

Los objetos que se fabrican con Carpintería se listan en `ObjCarpintero.dat`, con el mismo formato que `ArmasHerrero.dat` y `NumObjs` en `[INIT]`. Del `Obj.dat`, la carpintería usa `Madera` y `MaderaElfica`, la leña común y élfica que consume, y `SkCarpinteria`, el skill necesario. El servidor lee `Madera` sólo si el objeto tiene `SkCarpinteria` mayor a 0. El modificador de clase es 1 para el Trabajador y 3 para las demás clases.

La Flecha (`[OBJ480]`) es la entrada 1 de `ObjCarpintero.dat`:

```ini
[OBJ480]
Name=Flecha
GrhIndex=752
ObjType=32
Agarrable=0
MinHit=1
MaxHit=3
Valor=16
Crucial=1
CP1=MAGO
CP2=DRUIDA
Madera=1
Upgrade=551
SkCarpinteria=20
```

Para fabricar con Carpintería, el personaje equipa el Serrucho (`[OBJ198]`) y lo usa. A diferencia de la herrería, no necesita hacer clic sobre ningún objeto del mapa: la ventana se abre en el acto, con los objetos de `ObjCarpintero.dat` que alcanza con su skill. Cada fila muestra el gráfico, el texto "Require madera" con la `Madera` y la `MaderaElfica`, y un botón Construir. Si el personaje no alcanza ningún objeto, la ventana muestra el mensaje "No puedes construir ningun objeto porque no tienes suficientes puntos en carpinteria".
