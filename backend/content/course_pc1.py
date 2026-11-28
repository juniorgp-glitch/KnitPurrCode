"""k-pc1 · Fundamentos de C: output, variables, input, arithmetic and formatting."""

from backend.content.base import Exercise, L, R

COURSE = "k-pc1"

HEAD = "#include <stdio.h>\n\nint main() {\n"

EXERCISES = [
    Exercise(
        slug="pc1-hola",
        course=COURSE,
        level=1,
        lang="c",
        minutes=8,
        title=L("Hola, MichiCode", "Hola, MichiCode", "Hello, MichiCode"),
        statement=L(
            "Escribe un programa que muestre exactamente estas dos líneas:\n¡Hola, mundo!\nSoy MichiCode y tejo con código.",
            "Escriu un programa que mostri exactament aquestes dues línies:\n¡Hola, mundo!\nSoy MichiCode y tejo con código.",
            "Write a program that prints exactly these two lines:\n¡Hola, mundo!\nSoy MichiCode y tejo con código.",
        ),
        objectives=[
            L("Usar printf para mostrar texto.", "Fer servir printf per mostrar text.", "Use printf to print text."),
            L("Saltar de línea con \\n.", "Saltar de línia amb \\n.", "Break lines with \\n."),
        ],
        concepts=["printf", "include", "main"],
        starter=HEAD + "    // Muestra aquí las dos líneas\n    return 0;\n}\n",
        solution=HEAD
        + '    printf("¡Hola, mundo!\\n");\n    printf("Soy MichiCode y tejo con código.\\n");\n    return 0;\n}\n',
        inputs=["", ""],
        visible=1,
        requirements=[R("printf", "calls", L("Usa printf", "Fes servir printf", "Uses printf"), name="printf")],
        hints=[
            L(
                "Cada línea es un bloque printf con el texto dentro de las comillas.",
                "Cada línia és un bloc printf amb el text dins de les cometes.",
                "Each line is a printf block with the text inside the quotes.",
            ),
            L(
                "Al final del texto de cada printf escribe \\n para saltar de línea.",
                "Al final del text de cada printf escriu \\n per saltar de línia.",
                "At the end of each printf text write \\n to break the line.",
            ),
            L(
                "Comprueba mayúsculas, tildes y signos: la salida tiene que ser idéntica, carácter a carácter.",
                "Comprova majúscules, accents i signes: la sortida ha de ser idèntica, caràcter a caràcter.",
                "Check capitals, accents and punctuation: the output must match character by character.",
            ),
        ],
    ),
    Exercise(
        slug="pc1-ovillos",
        course=COURSE,
        level=2,
        lang="c",
        minutes=12,
        title=L("Ovillos para todos", "Cabdells per a tothom", "Yarn for everyone"),
        statement=L(
            "Lee dos enteros: el número de ovillos y el número de gatos. Reparte los ovillos a partes iguales y muestra:\nCada gato recibe X ovillos\nSobran Y ovillos",
            "Llegeix dos enters: el nombre de cabdells i el nombre de gats. Reparteix els cabdells a parts iguals i mostra:\nCada gato recibe X ovillos\nSobran Y ovillos",
            "Read two integers: the number of yarn balls and the number of cats. Share the balls equally and print:\nCada gato recibe X ovillos\nSobran Y ovillos",
        ),
        objectives=[
            L("Leer datos con scanf y &.", "Llegir dades amb scanf i &.", "Read input with scanf and &."),
            L(
                "Distinguir la división entera / del resto %.",
                "Distingir la divisió entera / del residu %.",
                "Tell integer division / from remainder %.",
            ),
        ],
        concepts=["scanf", "variables", "division", "modulo"],
        starter=HEAD + "    int ovillos, gatos;\n    \n    return 0;\n}\n",
        solution=HEAD
        + '    int ovillos, gatos;\n    scanf("%d %d", &ovillos, &gatos);\n    printf("Cada gato recibe %d ovillos\\n", ovillos / gatos);\n    printf("Sobran %d ovillos\\n", ovillos % gatos);\n    return 0;\n}\n',
        inputs=["17 5", "30 6", "3 4", "100 7", "0 3"],
        requirements=[
            R("mod", "operator", L("Usa el operador %", "Fa servir l'operador %", "Uses the % operator"), op="%"),
            R("scanf", "calls", L("Lee con scanf", "Llegeix amb scanf", "Reads with scanf"), name="scanf"),
        ],
        hints=[
            L(
                "Necesitas un scanf con dos %d y la dirección de cada variable (&ovillos, &gatos).",
                "Necessites un scanf amb dos %d i l'adreça de cada variable (&ovillos, &gatos).",
                "You need one scanf with two %d and each variable's address (&ovillos, &gatos).",
            ),
            L(
                "Entre enteros, / da la parte entera de la división y % da lo que sobra.",
                "Entre enters, / dona la part entera de la divisió i % dona el que sobra.",
                "With integers, / gives the whole part of the division and % gives what's left.",
            ),
            L(
                'Muestra cada resultado con printf y un %d dentro del texto, por ejemplo "Sobran %d ovillos\\n".',
                'Mostra cada resultat amb printf i un %d dins del text, per exemple "Sobran %d ovillos\\n".',
                'Print each result with printf and a %d inside the text, e.g. "Sobran %d ovillos\\n".',
            ),
        ],
    ),
    Exercise(
        slug="pc1-temperatura",
        course=COURSE,
        level=3,
        lang="c",
        minutes=15,
        title=L("El termómetro del taller", "El termòmetre del taller", "The workshop thermometer"),
        statement=L(
            "Lee una temperatura en grados Celsius (puede tener decimales) y muestra, con un decimal:\nFahrenheit: F\nKelvin: K\nFórmulas: F = C · 9 / 5 + 32 y K = C + 273.15",
            "Llegeix una temperatura en graus Celsius (pot tenir decimals) i mostra, amb un decimal:\nFahrenheit: F\nKelvin: K\nFórmules: F = C · 9 / 5 + 32 i K = C + 273.15",
            "Read a temperature in degrees Celsius (it may have decimals) and print, with one decimal:\nFahrenheit: F\nKelvin: K\nFormulas: F = C · 9 / 5 + 32 and K = C + 273.15",
        ),
        objectives=[
            L(
                "Trabajar con double y leerlo con %lf.",
                "Treballar amb double i llegir-lo amb %lf.",
                "Work with double and read it with %lf.",
            ),
            L("Formatear decimales con %.1f.", "Formatar decimals amb %.1f.", "Format decimals with %.1f."),
            L(
                "Evitar la división entera en 9 / 5.",
                "Evitar la divisió entera a 9 / 5.",
                "Avoid integer division in 9 / 5.",
            ),
        ],
        concepts=["double", "scanf", "printf-format", "division"],
        starter=HEAD + "    double celsius;\n    \n    return 0;\n}\n",
        solution=HEAD
        + '    double celsius;\n    scanf("%lf", &celsius);\n    double f = celsius * 9.0 / 5.0 + 32;\n    double k = celsius + 273.15;\n    printf("Fahrenheit: %.1f\\n", f);\n    printf("Kelvin: %.1f\\n", k);\n    return 0;\n}\n',
        inputs=["25", "-40", "36.6", "0", "100.5"],
        requirements=[
            R(
                "double",
                "uses",
                L("Declara variables decimales", "Declara variables decimals", "Declares decimal variables"),
                node="decl",
            )
        ],
        hints=[
            L(
                'Un double se lee con scanf("%lf", &celsius). Con %f lo leerías mal.',
                'Un double es llegeix amb scanf("%lf", &celsius). Amb %f el llegiries malament.',
                'A double is read with scanf("%lf", &celsius). With %f it would be read wrong.',
            ),
            L(
                "9 / 5 entre enteros vale 1. Escribe 9.0 / 5.0 para que la división tenga decimales.",
                "9 / 5 entre enters val 1. Escriu 9.0 / 5.0 perquè la divisió tingui decimals.",
                "9 / 5 with integers is 1. Write 9.0 / 5.0 so the division keeps decimals.",
            ),
            L(
                "Para mostrar un decimal usa %.1f en printf.",
                "Per mostrar un decimal fes servir %.1f a printf.",
                "To print one decimal use %.1f in printf.",
            ),
        ],
    ),
    Exercise(
        slug="pc1-cambio",
        course=COURSE,
        level=4,
        lang="c",
        minutes=25,
        title=L("El cambio de la mercería", "El canvi de la merceria", "Change at the haberdashery"),
        statement=L(
            "Lee el precio y lo que paga el cliente, los dos en céntimos. Muestra el cambio con el mínimo número de monedas (200, 100, 50, 20, 10, 5, 2 y 1 céntimos), una línea por cada tipo de moneda que se use:\nN x M cent\nSi no hay cambio, muestra «Sin cambio». Si paga menos del precio, muestra «Faltan X cent».",
            "Llegeix el preu i el que paga el client, tots dos en cèntims. Mostra el canvi amb el mínim nombre de monedes (200, 100, 50, 20, 10, 5, 2 i 1 cèntims), una línia per cada tipus de moneda que es faci servir:\nN x M cent\nSi no hi ha canvi, mostra «Sin cambio». Si paga menys del preu, mostra «Faltan X cent».",
            "Read the price and what the customer pays, both in cents. Print the change with the fewest coins (200, 100, 50, 20, 10, 5, 2 and 1 cents), one line per coin type used:\nN x M cent\nIf there is no change print «Sin cambio». If they pay less than the price print «Faltan X cent».",
        ),
        objectives=[
            L(
                "Guardar las monedas en un array y recorrerlo con un bucle.",
                "Desar les monedes en un array i recórrer-lo amb un bucle.",
                "Store the coins in an array and loop over it.",
            ),
            L(
                "Aplicar un algoritmo voraz con / y %.",
                "Aplicar un algorisme voraç amb / i %.",
                "Apply a greedy algorithm with / and %.",
            ),
            L("Cubrir los casos especiales.", "Cobrir els casos especials.", "Handle the special cases."),
        ],
        concepts=["array", "for", "modulo", "if"],
        starter=HEAD + '    int precio, pagado;\n    scanf("%d %d", &precio, &pagado);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int precio, pagado;\n    scanf("%d %d", &precio, &pagado);\n    int monedas[8] = {200, 100, 50, 20, 10, 5, 2, 1};\n    int cambio = pagado - precio;\n    if (cambio < 0) {\n        printf("Faltan %d cent\\n", -cambio);\n    } else if (cambio == 0) {\n        printf("Sin cambio\\n");\n    } else {\n        for (int i = 0; i < 8; i++) {\n            int n = cambio / monedas[i];\n            if (n > 0) {\n                printf("%d x %d cent\\n", n, monedas[i]);\n            }\n            cambio = cambio % monedas[i];\n        }\n    }\n    return 0;\n}\n',
        inputs=["315 500", "250 250", "999 1000", "120 100", "1 400"],
        requirements=[
            R(
                "array",
                "array",
                L("Usa un array de monedas", "Fa servir un array de monedes", "Uses an array of coins"),
            ),
            R(
                "loop",
                "loop",
                L("Recorre las monedas con un bucle", "Recorre les monedes amb un bucle", "Loops over the coins"),
            ),
        ],
        hints=[
            L(
                "Primero calcula cambio = pagado - precio y trata aparte los casos negativo y cero con if / else if.",
                "Primer calcula cambio = pagado - precio i tracta a part els casos negatiu i zero amb if / else if.",
                "First compute cambio = pagado - precio and handle the negative and zero cases with if / else if.",
            ),
            L(
                "Declara int monedas[8] = {200, 100, …, 1} y recórrelo con un for de i = 0 a 7.",
                "Declara int monedas[8] = {200, 100, …, 1} i recorre'l amb un for de i = 0 a 7.",
                "Declare int monedas[8] = {200, 100, …, 1} and loop with a for from i = 0 to 7.",
            ),
            L(
                "En cada vuelta: cuántas caben = cambio / moneda; lo que queda = cambio % moneda. Muestra la línea solo si caben más de 0.",
                "A cada volta: quantes hi caben = cambio / moneda; el que queda = cambio % moneda. Mostra la línia només si n'hi caben més de 0.",
                "Each round: how many fit = cambio / coin; what's left = cambio % coin. Print the line only if more than 0 fit.",
            ),
        ],
    ),
    Exercise(
        slug="pc1-reloj",
        course=COURSE,
        level=5,
        lang="c",
        minutes=25,
        title=L("El reloj de la tejedora", "El rellotge de la teixidora", "The knitter's clock"),
        statement=L(
            "Lee una cantidad de segundos (entero, puede ser muy grande) y muéstrala como tiempo.\n• Menos de un día: HH:MM:SS (siempre dos cifras, por ejemplo 01:05:09)\n• Un día o más: Dd HH:MM:SS (por ejemplo 2d 03:00:01)\n• Si es negativa: «Tiempo no válido».",
            "Llegeix una quantitat de segons (enter, pot ser molt gran) i mostra-la com a temps.\n• Menys d'un dia: HH:MM:SS (sempre dues xifres, per exemple 01:05:09)\n• Un dia o més: Dd HH:MM:SS (per exemple 2d 03:00:01)\n• Si és negativa: «Tiempo no válido».",
            "Read an amount of seconds (an integer, possibly very large) and print it as a time.\n• Less than a day: HH:MM:SS (always two digits, e.g. 01:05:09)\n• A day or more: Dd HH:MM:SS (e.g. 2d 03:00:01)\n• If negative: «Tiempo no válido».",
        ),
        objectives=[
            L(
                "Usar long long para números grandes.",
                "Fer servir long long per a nombres grans.",
                "Use long long for large numbers.",
            ),
            L(
                "Descomponer con / y % en días, horas, minutos y segundos.",
                "Descompondre amb / i % en dies, hores, minuts i segons.",
                "Break down with / and % into days, hours, minutes and seconds.",
            ),
            L("Rellenar con ceros: %02lld.", "Omplir amb zeros: %02lld.", "Zero-pad: %02lld."),
        ],
        concepts=["long long", "modulo", "printf-format", "if"],
        starter=HEAD + "    long long segundos;\n    \n    return 0;\n}\n",
        solution=HEAD
        + '    long long segundos;\n    scanf("%lld", &segundos);\n    if (segundos < 0) {\n        printf("Tiempo no válido\\n");\n        return 0;\n    }\n    long long dias = segundos / 86400;\n    long long resto = segundos % 86400;\n    long long h = resto / 3600;\n    long long m = resto % 3600 / 60;\n    long long s = resto % 60;\n    if (dias > 0) {\n        printf("%lldd ", dias);\n    }\n    printf("%02lld:%02lld:%02lld\\n", h, m, s);\n    return 0;\n}\n',
        inputs=["3909", "183601", "59", "-5", "86400", "9999999999"],
        requirements=[
            R("mod", "operator", L("Usa el operador %", "Fa servir l'operador %", "Uses the % operator"), op="%")
        ],
        hints=[
            L(
                "Un día tiene 86400 segundos, una hora 3600. Con / sacas cuántos caben y con % lo que queda.",
                "Un dia té 86400 segons, una hora 3600. Amb / treus quants n'hi caben i amb % el que queda.",
                "A day has 86400 seconds, an hour 3600. Use / for how many fit and % for the rest.",
            ),
            L(
                "Para un long long el formato es %lld (en scanf y en printf).",
                "Per a un long long el format és %lld (a scanf i a printf).",
                "For a long long the format is %lld (in scanf and printf).",
            ),
            L(
                "%02lld rellena con un cero a la izquierda si el número tiene una sola cifra.",
                "%02lld omple amb un zero a l'esquerra si el número té una sola xifra.",
                "%02lld adds a leading zero when the number has one digit.",
            ),
        ],
    ),
    Exercise(
        slug="pc1-tabla",
        course=COURSE,
        level=6,
        lang="c",
        minutes=35,
        title=L("Tabla de multiplicar alineada", "Taula de multiplicar alineada", "Aligned multiplication table"),
        statement=L(
            "Lee n (1 ≤ n ≤ 12) y muestra la tabla de multiplicar de n × n. Todas las columnas tienen el mismo ancho: el número de cifras de n·n más 1, alineando los números a la derecha. Si n está fuera de rango, muestra «Fuera de rango».\nEjemplo con n = 3:\n 1 2 3\n 2 4 6\n 3 6 9",
            "Llegeix n (1 ≤ n ≤ 12) i mostra la taula de multiplicar de n × n. Totes les columnes tenen la mateixa amplada: el nombre de xifres de n·n més 1, alineant els números a la dreta. Si n és fora de rang, mostra «Fuera de rango».\nExemple amb n = 3:\n 1 2 3\n 2 4 6\n 3 6 9",
            "Read n (1 ≤ n ≤ 12) and print the n × n multiplication table. All columns share the same width: the number of digits of n·n plus 1, right-aligned. If n is out of range print «Fuera de rango».\nExample with n = 3:\n 1 2 3\n 2 4 6\n 3 6 9",
        ),
        objectives=[
            L(
                "Anidar bucles para recorrer filas y columnas.",
                "Imbricar bucles per recórrer files i columnes.",
                "Nest loops to go through rows and columns.",
            ),
            L(
                "Calcular el número de cifras con un bucle.",
                "Calcular el nombre de xifres amb un bucle.",
                "Count digits with a loop.",
            ),
            L(
                "Usar un ancho variable en printf: %*d.",
                "Fer servir una amplada variable a printf: %*d.",
                "Use a variable width in printf: %*d.",
            ),
        ],
        concepts=["nested-loops", "printf-format", "functions"],
        starter=HEAD + '    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint cifras(int x) {\n    int c = 1;\n    while (x >= 10) {\n        x = x / 10;\n        c++;\n    }\n    return c;\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    if (n < 1 || n > 12) {\n        printf("Fuera de rango\\n");\n        return 0;\n    }\n    int ancho = cifras(n * n) + 1;\n    for (int i = 1; i <= n; i++) {\n        for (int j = 1; j <= n; j++) {\n            printf("%*d", ancho, i * j);\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n',
        inputs=["3", "4", "1", "12", "0", "10"],
        requirements=[
            R(
                "nested",
                "uses",
                L(
                    "Usa dos bucles for (anidados)",
                    "Fa servir dos bucles for (imbricats)",
                    "Uses two (nested) for loops",
                ),
                node=["for", "while"],
                min=2,
            ),
            R(
                "func",
                "functions",
                L(
                    "Define al menos una función propia",
                    "Defineix almenys una funció pròpia",
                    "Defines at least one function of your own",
                ),
                min=1,
            ),
        ],
        hints=[
            L(
                "Haz una función int cifras(int x) que divida entre 10 en un bucle hasta que x < 10, contando las vueltas.",
                "Fes una funció int cifras(int x) que divideixi entre 10 en un bucle fins que x < 10, comptant les voltes.",
                "Write a function int cifras(int x) that divides by 10 in a loop until x < 10, counting the rounds.",
            ),
            L(
                "El ancho es cifras(n * n) + 1. Un for para las filas (i) y dentro otro para las columnas (j).",
                "L'amplada és cifras(n * n) + 1. Un for per a les files (i) i a dins un altre per a les columnes (j).",
                "The width is cifras(n * n) + 1. One for for rows (i) and another inside for columns (j).",
            ),
            L(
                'printf("%*d", ancho, i * j) usa ancho como anchura. Al terminar cada fila, printf("\\n").',
                'printf("%*d", ancho, i * j) fa servir ancho com a amplada. En acabar cada fila, printf("\\n").',
                'printf("%*d", ancho, i * j) uses ancho as the width. After each row, printf("\\n").',
            ),
        ],
    ),
]
