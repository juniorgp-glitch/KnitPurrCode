"""k-art · Arte ASCII con bucles (C): loops, nested loops, symmetry and patterns."""

from backend.content.base import Exercise, L, R

COURSE = "k-art"
HEAD = "#include <stdio.h>\n\nint main() {\n"

EXERCISES = [
    Exercise(
        slug="art-linea",
        course=COURSE,
        level=1,
        lang="c",
        minutes=8,
        title=L("Una hilera de puntos", "Una filera de punts", "A row of stitches"),
        statement=L(
            "Lee n y muestra una línea con n asteriscos seguidos (*). Si n es 0 o negativo, muestra una línea vacía.",
            "Llegeix n i mostra una línia amb n asteriscs seguits (*). Si n és 0 o negatiu, mostra una línia buida.",
            "Read n and print one line with n asterisks in a row (*). If n is 0 or negative, print an empty line.",
        ),
        objectives=[
            L(
                "Repetir una acción n veces con for.",
                "Repetir una acció n vegades amb for.",
                "Repeat an action n times with for.",
            ),
            L("Saltar de línea solo al final.", "Saltar de línia només al final.", "Break the line only at the end."),
        ],
        concepts=["for", "printf"],
        starter=HEAD + '    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int n;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        printf("*");\n    }\n    printf("\\n");\n    return 0;\n}\n',
        inputs=["5", "1", "12", "0"],
        requirements=[R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop"))],
        hints=[
            L(
                "Arrastra un bloque for: for (int i = 0; i < n; i++) da exactamente n vueltas.",
                "Arrossega un bloc for: for (int i = 0; i < n; i++) fa exactament n voltes.",
                "Drag a for block: for (int i = 0; i < n; i++) runs exactly n times.",
            ),
            L(
                'Dentro del bucle, un printf("*") sin \\n.',
                'Dins del bucle, un printf("*") sense \\n.',
                'Inside the loop, a printf("*") without \\n.',
            ),
            L(
                'Después del bucle (fuera de él), un printf("\\n").',
                'Després del bucle (fora d\'ell), un printf("\\n").',
                'After the loop (outside it), a printf("\\n").',
            ),
        ],
    ),
    Exercise(
        slug="art-rectangulo",
        course=COURSE,
        level=2,
        lang="c",
        minutes=12,
        title=L("Rectángulo de lana", "Rectangle de llana", "Yarn rectangle"),
        statement=L(
            "Lee el ancho y el alto y dibuja un rectángulo relleno de # con ese tamaño.",
            "Llegeix l'amplada i l'alçada i dibuixa un rectangle ple de # amb aquesta mida.",
            "Read the width and height and draw a filled rectangle of # with that size.",
        ),
        objectives=[
            L("Anidar un bucle dentro de otro.", "Imbricar un bucle dins d'un altre.", "Nest one loop inside another."),
            L(
                "Distinguir filas (externo) y columnas (interno).",
                "Distingir files (extern) i columnes (intern).",
                "Tell rows (outer) from columns (inner).",
            ),
        ],
        concepts=["nested-loops"],
        starter=HEAD + '    int ancho, alto;\n    scanf("%d %d", &ancho, &alto);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int ancho, alto;\n    scanf("%d %d", &ancho, &alto);\n    for (int f = 0; f < alto; f++) {\n        for (int c = 0; c < ancho; c++) {\n            printf("#");\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n',
        inputs=["4 3", "1 1", "7 2", "2 5"],
        requirements=[
            R(
                "nested",
                "uses",
                L("Usa dos bucles anidados", "Fa servir dos bucles imbricats", "Uses two nested loops"),
                node=["for", "while"],
                min=2,
            )
        ],
        hints=[
            L(
                "El bucle de fuera cuenta filas (alto) y el de dentro, columnas (ancho).",
                "El bucle de fora compta files (alto) i el de dins, columnes (ancho).",
                "The outer loop counts rows (alto) and the inner one columns (ancho).",
            ),
            L(
                "Arrastra un for dentro de la boca de otro for.",
                "Arrossega un for dins de la boca d'un altre for.",
                "Drag a for into the mouth of another for.",
            ),
            L(
                "El salto de línea va después del bucle interno pero dentro del externo.",
                "El salt de línia va després del bucle intern però dins de l'extern.",
                "The line break goes after the inner loop but inside the outer one.",
            ),
        ],
    ),
    Exercise(
        slug="art-escalera",
        course=COURSE,
        level=3,
        lang="c",
        minutes=15,
        title=L("Escalera de puntos", "Escala de punts", "Stitch staircase"),
        statement=L(
            "Lee n y dibuja un triángulo: la fila i (de 1 a n) tiene i asteriscos.",
            "Llegeix n i dibuixa un triangle: la fila i (d'1 a n) té i asteriscs.",
            "Read n and draw a triangle: row i (from 1 to n) has i asterisks.",
        ),
        objectives=[
            L(
                "Usar la variable del bucle externo como límite del interno.",
                "Fer servir la variable del bucle extern com a límit de l'intern.",
                "Use the outer loop variable as the inner loop's limit.",
            ),
        ],
        concepts=["nested-loops"],
        starter=HEAD + '    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int n;\n    scanf("%d", &n);\n    for (int i = 1; i <= n; i++) {\n        for (int j = 0; j < i; j++) {\n            printf("*");\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n',
        inputs=["4", "1", "6"],
        requirements=[
            R(
                "nested",
                "uses",
                L("Usa dos bucles anidados", "Fa servir dos bucles imbricats", "Uses two nested loops"),
                node=["for", "while"],
                min=2,
            )
        ],
        hints=[
            L(
                "Fila 1 → 1 asterisco, fila 2 → 2… El número de asteriscos depende de la fila.",
                "Fila 1 → 1 asterisc, fila 2 → 2… El nombre d'asteriscs depèn de la fila.",
                "Row 1 → 1 asterisk, row 2 → 2… The count depends on the row.",
            ),
            L(
                "Haz que el for externo vaya de i = 1 a i <= n.",
                "Fes que el for extern vagi d'i = 1 a i <= n.",
                "Make the outer for go from i = 1 to i <= n.",
            ),
            L(
                "El interno repite mientras j < i.",
                "L'intern repeteix mentre j < i.",
                "The inner one repeats while j < i.",
            ),
        ],
    ),
    Exercise(
        slug="art-piramide",
        course=COURSE,
        level=4,
        lang="c",
        minutes=20,
        title=L("La pirámide de ovillos", "La piràmide de cabdells", "The yarn pyramid"),
        statement=L(
            "Lee n y dibuja una pirámide centrada de n filas: la fila i tiene 2·i − 1 asteriscos y delante los espacios necesarios para centrarla (n − i). No pongas espacios al final de las líneas.\nEjemplo con n = 3:\n  *\n ***\n*****",
            "Llegeix n i dibuixa una piràmide centrada de n files: la fila i té 2·i − 1 asteriscs i davant els espais necessaris per centrar-la (n − i). No posis espais al final de les línies.\nExemple amb n = 3:\n  *\n ***\n*****",
            "Read n and draw a centred pyramid of n rows: row i has 2·i − 1 asterisks preceded by the spaces needed to centre it (n − i). Don't leave trailing spaces.\nExample with n = 3:\n  *\n ***\n*****",
        ),
        objectives=[
            L(
                "Usar dos bucles internos seguidos (espacios y asteriscos).",
                "Fer servir dos bucles interns seguits (espais i asteriscs).",
                "Use two inner loops in a row (spaces and asterisks).",
            ),
            L(
                "Encontrar la fórmula de cada fila.",
                "Trobar la fórmula de cada fila.",
                "Find the formula for each row.",
            ),
        ],
        concepts=["nested-loops", "formulas"],
        starter=HEAD + '    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution=HEAD
        + '    int n;\n    scanf("%d", &n);\n    for (int i = 1; i <= n; i++) {\n        for (int s = 0; s < n - i; s++) {\n            printf(" ");\n        }\n        for (int a = 0; a < 2 * i - 1; a++) {\n            printf("*");\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n',
        inputs=["3", "1", "5", "8"],
        requirements=[
            R(
                "loops",
                "uses",
                L("Usa al menos tres bucles", "Fa servir almenys tres bucles", "Uses at least three loops"),
                node=["for", "while"],
                min=3,
            )
        ],
        hints=[
            L(
                "Cada fila tiene dos partes: primero espacios, luego asteriscos. Son dos for, uno detrás de otro, dentro del for de filas.",
                "Cada fila té dues parts: primer espais, després asteriscs. Són dos for, un darrere l'altre, dins del for de files.",
                "Each row has two parts: spaces first, then asterisks. That's two fors, one after the other, inside the row for.",
            ),
            L("En la fila i hay n − i espacios.", "A la fila i hi ha n − i espais.", "Row i has n − i spaces."),
            L(
                "Y 2 * i − 1 asteriscos: 1, 3, 5…",
                "I 2 * i − 1 asteriscs: 1, 3, 5…",
                "And 2 * i − 1 asterisks: 1, 3, 5…",
            ),
        ],
    ),
    Exercise(
        slug="art-rombo",
        course=COURSE,
        level=5,
        lang="c",
        minutes=30,
        title=L("Rombo de punto", "Rombe de punt", "Stitch diamond"),
        statement=L(
            "Lee un número impar n y dibuja un rombo de letras o cuyo ancho máximo es n (la fila central). Si n es par o menor que 1, muestra «n debe ser impar y positivo». Sin espacios al final de las líneas.\nEjemplo con n = 5:\n  o\n ooo\nooooo\n ooo\n  o",
            "Llegeix un nombre senar n i dibuixa un rombe de lletres o l'amplada màxima del qual és n (la fila central). Si n és parell o més petit que 1, mostra «n debe ser impar y positivo». Sense espais al final de les línies.\nExemple amb n = 5:\n  o\n ooo\nooooo\n ooo\n  o",
            "Read an odd number n and draw a diamond of letters o whose widest row is n (the middle one). If n is even or below 1 print «n debe ser impar y positivo». No trailing spaces.\nExample with n = 5:\n  o\n ooo\nooooo\n ooo\n  o",
        ),
        objectives=[
            L(
                "Reutilizar código con una función que dibuja una fila.",
                "Reutilitzar codi amb una funció que dibuixa una fila.",
                "Reuse code with a function that draws one row.",
            ),
            L("Recorrer hacia arriba y hacia abajo.", "Recórrer cap amunt i cap avall.", "Count up and then down."),
        ],
        concepts=["functions", "nested-loops", "validation"],
        starter=HEAD + '    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nvoid fila(int espacios, int letras) {\n    for (int i = 0; i < espacios; i++) {\n        printf(" ");\n    }\n    for (int i = 0; i < letras; i++) {\n        printf("o");\n    }\n    printf("\\n");\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    if (n < 1 || n % 2 == 0) {\n        printf("n debe ser impar y positivo\\n");\n        return 0;\n    }\n    int mitad = n / 2;\n    for (int i = 0; i <= mitad; i++) {\n        fila(mitad - i, 2 * i + 1);\n    }\n    for (int i = mitad - 1; i >= 0; i--) {\n        fila(mitad - i, 2 * i + 1);\n    }\n    return 0;\n}\n',
        inputs=["5", "1", "7", "4", "-3", "9"],
        requirements=[
            R(
                "func",
                "functions",
                L(
                    "Define una función para dibujar una fila",
                    "Defineix una funció per dibuixar una fila",
                    "Defines a function that draws a row",
                ),
                min=1,
            )
        ],
        hints=[
            L(
                "Crea void fila(int espacios, int letras) que dibuje una línea: espacios, letras y salto.",
                "Crea void fila(int espacios, int letras) que dibuixi una línia: espais, lletres i salt.",
                "Create void fila(int espacios, int letras) that draws one line: spaces, letters and a break.",
            ),
            L(
                "Con mitad = n / 2: la parte de arriba va de i = 0 a mitad con fila(mitad − i, 2·i + 1).",
                "Amb mitad = n / 2: la part de dalt va d'i = 0 a mitad amb fila(mitad − i, 2·i + 1).",
                "With mitad = n / 2: the top half goes from i = 0 to mitad calling fila(mitad − i, 2·i + 1).",
            ),
            L(
                "La parte de abajo es igual pero contando hacia atrás desde mitad − 1 hasta 0 (i--).",
                "La part de baix és igual però comptant enrere des de mitad − 1 fins a 0 (i--).",
                "The bottom half is the same counting down from mitad − 1 to 0 (i--).",
            ),
        ],
    ),
    Exercise(
        slug="art-ajedrez",
        course=COURSE,
        level=6,
        lang="c",
        minutes=40,
        title=L("Manta de cuadros con marco", "Manta de quadres amb marc", "Framed checkered blanket"),
        statement=L(
            "Lee n (casillas por lado) y k (tamaño de cada casilla). Dibuja un tablero de n × n casillas de k × k caracteres alternando # y . (la esquina superior izquierda es #), rodeado por un marco: esquinas +, bordes horizontales - y verticales |.\nEjemplo con n = 2, k = 2:\n+----+\n|##..|\n|##..|\n|..##|\n|..##|\n+----+\nSi n o k son menores que 1, muestra «Medidas no válidas».",
            "Llegeix n (caselles per costat) i k (mida de cada casella). Dibuixa un tauler de n × n caselles de k × k caràcters alternant # i . (la cantonada superior esquerra és #), envoltat per un marc: cantonades +, vores horitzontals - i verticals |.\nExemple amb n = 2, k = 2:\n+----+\n|##..|\n|##..|\n|..##|\n|..##|\n+----+\nSi n o k són més petits que 1, mostra «Medidas no válidas».",
            "Read n (squares per side) and k (size of each square). Draw an n × n board of k × k-character squares alternating # and . (top-left is #), surrounded by a frame: corners +, horizontal edges - and vertical edges |.\nExample with n = 2, k = 2:\n+----+\n|##..|\n|##..|\n|..##|\n|..##|\n+----+\nIf n or k is below 1 print «Medidas no válidas».",
        ),
        objectives=[
            L(
                "Pasar de coordenadas de carácter a coordenadas de casilla con /.",
                "Passar de coordenades de caràcter a coordenades de casella amb /.",
                "Go from character coordinates to square coordinates with /.",
            ),
            L(
                "Decidir el color con la paridad de (fila + columna).",
                "Decidir el color amb la paritat de (fila + columna).",
                "Choose the colour from the parity of (row + column).",
            ),
            L(
                "Organizar el dibujo en funciones.",
                "Organitzar el dibuix en funcions.",
                "Organise the drawing into functions.",
            ),
        ],
        concepts=["nested-loops", "functions", "modulo", "division"],
        starter=HEAD + '    int n, k;\n    scanf("%d %d", &n, &k);\n    \n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nvoid borde(int ancho) {\n    printf("+");\n    for (int i = 0; i < ancho; i++) {\n        printf("-");\n    }\n    printf("+\\n");\n}\n\nint main() {\n    int n, k;\n    scanf("%d %d", &n, &k);\n    if (n < 1 || k < 1) {\n        printf("Medidas no válidas\\n");\n        return 0;\n    }\n    int lado = n * k;\n    borde(lado);\n    for (int f = 0; f < lado; f++) {\n        printf("|");\n        for (int c = 0; c < lado; c++) {\n            if ((f / k + c / k) % 2 == 0) {\n                printf("#");\n            } else {\n                printf(".");\n            }\n        }\n        printf("|\\n");\n    }\n    borde(lado);\n    return 0;\n}\n',
        inputs=["2 2", "3 1", "1 3", "4 2", "0 2"],
        requirements=[
            R(
                "nested",
                "uses",
                L("Usa bucles anidados", "Fa servir bucles imbricats", "Uses nested loops"),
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
                "El tablero mide lado = n · k caracteres. Recorre cada carácter (f, c) de 0 a lado − 1.",
                "El tauler fa lado = n · k caràcters. Recorre cada caràcter (f, c) de 0 a lado − 1.",
                "The board is lado = n · k characters. Visit each character (f, c) from 0 to lado − 1.",
            ),
            L(
                "La casilla de un carácter es (f / k, c / k). Si (f / k + c / k) es par, toca #; si no, .",
                "La casella d'un caràcter és (f / k, c / k). Si (f / k + c / k) és parell, toca #; si no, .",
                "A character's square is (f / k, c / k). If (f / k + c / k) is even it's #; otherwise .",
            ),
            L(
                "Una función void borde(int ancho) dibuja «+---+» y la usas arriba y abajo. Cada fila empieza y acaba con |.",
                "Una funció void borde(int ancho) dibuixa «+---+» i la fas servir a dalt i a baix. Cada fila comença i acaba amb |.",
                "A function void borde(int ancho) draws «+---+» and you use it top and bottom. Each row starts and ends with |.",
            ),
        ],
    ),
]
