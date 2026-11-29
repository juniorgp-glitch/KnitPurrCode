"""k-arr · Arrays y estadística en C: sums, maximum, mean, reversing, sorting by hand, the mode."""

from backend.content.base import Exercise, L, R

COURSE = "k-arr"
HEAD = "#include <stdio.h>\n\nint main() {\n"
READ_N = '    int n;\n    scanf("%d", &n);\n    int v[100];\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n'

EXERCISES = [
    Exercise(
        slug="arr-suma",
        course=COURSE,
        level=1,
        lang="c",
        minutes=8,
        title=L("Cinco ovillos en la cesta", "Cinc cabdells a la cistella", "Five yarn balls in the basket"),
        statement=L(
            "Lee los metros de 5 ovillos (enteros), guárdalos en un array y muestra «Total: N metros».",
            "Llegeix els metres de 5 cabdells (enters), desa'ls en un array i mostra «Total: N metros».",
            "Read the length in metres of 5 yarn balls (integers), store them in an array and print «Total: N metros».",
        ),
        objectives=[
            L("Declarar un array de tamaño fijo.", "Declarar un array de mida fixa.", "Declare a fixed-size array."),
            L("Recorrerlo con un for.", "Recórrer-lo amb un for.", "Walk through it with a for."),
        ],
        concepts=["array", "for"],
        starter=HEAD + "    int metros[5];\n    \n    return 0;\n}\n",
        solution=HEAD
        + '    int metros[5];\n    int total = 0;\n    for (int i = 0; i < 5; i++) {\n        scanf("%d", &metros[i]);\n        total += metros[i];\n    }\n    printf("Total: %d metros\\n", total);\n    return 0;\n}\n',
        inputs=["10 20 30 40 50", "1 1 1 1 1", "0 0 7 0 0", "100 250 75 5 70"],
        requirements=[R("array", "array", L("Usa un array", "Fa servir un array", "Uses an array"))],
        hints=[
            L(
                "int metros[5]; reserva cinco cajas: metros[0] … metros[4].",
                "int metros[5]; reserva cinc capses: metros[0] … metros[4].",
                "int metros[5]; reserves five boxes: metros[0] … metros[4].",
            ),
            L(
                'En el for, lee con scanf("%d", &metros[i]).',
                'Al for, llegeix amb scanf("%d", &metros[i]).',
                'Inside the for, read with scanf("%d", &metros[i]).',
            ),
            L(
                "Ve sumando en una variable total que empieza en 0.",
                "Ves sumant en una variable total que comença a 0.",
                "Keep adding into a total variable that starts at 0.",
            ),
        ],
    ),
    Exercise(
        slug="arr-maximo",
        course=COURSE,
        level=2,
        lang="c",
        minutes=12,
        title=L("El ovillo más largo", "El cabdell més llarg", "The longest yarn ball"),
        statement=L(
            "Lee n (1 a 100) y después n enteros. Muestra el mayor y la posición en la que aparece por primera vez (empezando en 1):\nMáximo: X\nPosición: P",
            "Llegeix n (1 a 100) i després n enters. Mostra el més gran i la posició on apareix per primer cop (començant per 1):\nMáximo: X\nPosición: P",
            "Read n (1 to 100) and then n integers. Print the largest and the position where it first appears (starting at 1):\nMáximo: X\nPosición: P",
        ),
        objectives=[
            L("Leer un array de tamaño variable.", "Llegir un array de mida variable.", "Read a variable-size array."),
            L(
                "Guardar el mejor valor y su posición.",
                "Desar el millor valor i la seva posició.",
                "Keep the best value and its position.",
            ),
        ],
        concepts=["array", "max"],
        starter=HEAD + READ_N + "    \n    return 0;\n}\n",
        solution=HEAD
        + READ_N
        + '    int max = v[0];\n    int pos = 0;\n    for (int i = 1; i < n; i++) {\n        if (v[i] > max) {\n            max = v[i];\n            pos = i;\n        }\n    }\n    printf("Máximo: %d\\n", max);\n    printf("Posición: %d\\n", pos + 1);\n    return 0;\n}\n',
        inputs=["5\n3 9 2 9 1", "1\n-4", "4\n-5 -2 -8 -2", "6\n1 2 3 4 5 6"],
        requirements=[R("array", "array", L("Usa un array", "Fa servir un array", "Uses an array"))],
        hints=[
            L(
                "Empieza suponiendo que el máximo es v[0].",
                "Comença suposant que el màxim és v[0].",
                "Start assuming the maximum is v[0].",
            ),
            L(
                "Cambia el máximo solo si v[i] > max (con > te quedas con la primera vez).",
                "Canvia el màxim només si v[i] > max (amb > et quedes amb la primera vegada).",
                "Only change the maximum if v[i] > max (with > you keep the first time).",
            ),
            L(
                "La posición para personas empieza en 1: muestra pos + 1.",
                "La posició per a persones comença per 1: mostra pos + 1.",
                "Positions for people start at 1: print pos + 1.",
            ),
        ],
    ),
    Exercise(
        slug="arr-media",
        course=COURSE,
        level=3,
        lang="c",
        minutes=15,
        title=L("Notas de la clase", "Notes de la classe", "Class grades"),
        statement=L(
            "Lee n (1 a 100) y n notas enteras. Muestra la media con dos decimales y cuántas notas están por encima de la media:\nMedia: X.XX\nPor encima: N",
            "Llegeix n (1 a 100) i n notes enteres. Mostra la mitjana amb dos decimals i quantes notes estan per sobre de la mitjana:\nMedia: X.XX\nPor encima: N",
            "Read n (1 to 100) and n integer grades. Print the mean with two decimals and how many grades are above the mean:\nMedia: X.XX\nPor encima: N",
        ),
        objectives=[
            L("Recorrer el array dos veces.", "Recórrer l'array dues vegades.", "Walk through the array twice."),
            L("Evitar la división entera.", "Evitar la divisió entera.", "Avoid integer division."),
        ],
        concepts=["array", "double"],
        starter=HEAD + READ_N + "    \n    return 0;\n}\n",
        solution=HEAD
        + READ_N
        + '    int suma = 0;\n    for (int i = 0; i < n; i++) {\n        suma += v[i];\n    }\n    double media = (double) suma / n;\n    int encima = 0;\n    for (int i = 0; i < n; i++) {\n        if (v[i] > media) {\n            encima++;\n        }\n    }\n    printf("Media: %.2f\\n", media);\n    printf("Por encima: %d\\n", encima);\n    return 0;\n}\n',
        inputs=["4\n5 7 9 3", "1\n10", "3\n6 6 6", "5\n0 10 4 8 7"],
        requirements=[R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop"))],
        hints=[
            L(
                "Primero suma todas las notas; solo después puedes saber la media.",
                "Primer suma totes les notes; només després pots saber la mitjana.",
                "Add all the grades first; only then can you know the mean.",
            ),
            L(
                "(double) suma / n da decimales; suma / n sería división entera.",
                "(double) suma / n dona decimals; suma / n seria divisió entera.",
                "(double) suma / n gives decimals; suma / n would be integer division.",
            ),
            L(
                "Un segundo for cuenta las notas mayores que la media.",
                "Un segon for compta les notes més grans que la mitjana.",
                "A second for counts the grades greater than the mean.",
            ),
        ],
    ),
    Exercise(
        slug="arr-invertir",
        course=COURSE,
        level=4,
        lang="c",
        minutes=18,
        title=L("La fila al revés", "La fila al revés", "The row backwards"),
        statement=L(
            "Lee n (1 a 100) y n enteros, dales la vuelta dentro del mismo array (sin usar otro) y muéstralos separados por espacios.",
            "Llegeix n (1 a 100) i n enters, gira'ls dins del mateix array (sense fer-ne servir un altre) i mostra'ls separats per espais.",
            "Read n (1 to 100) and n integers, reverse them inside the same array (without another one) and print them separated by spaces.",
        ),
        objectives=[
            L(
                "Intercambiar dos posiciones con una variable auxiliar.",
                "Intercanviar dues posicions amb una variable auxiliar.",
                "Swap two positions with a helper variable.",
            ),
            L(
                "Separar con espacios sin uno de más al final.",
                "Separar amb espais sense un de més al final.",
                "Separate with spaces without an extra one at the end.",
            ),
        ],
        concepts=["array", "swap"],
        starter=HEAD + READ_N + "    \n    return 0;\n}\n",
        solution=HEAD
        + READ_N
        + '    for (int i = 0; i < n / 2; i++) {\n        int aux = v[i];\n        v[i] = v[n - 1 - i];\n        v[n - 1 - i] = aux;\n    }\n    for (int i = 0; i < n; i++) {\n        if (i > 0) {\n            printf(" ");\n        }\n        printf("%d", v[i]);\n    }\n    printf("\\n");\n    return 0;\n}\n',
        inputs=["5\n1 2 3 4 5", "1\n42", "4\n10 20 30 40", "6\n-1 0 1 -2 2 7"],
        requirements=[R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop"))],
        hints=[
            L(
                "Intercambia v[0] con v[n-1], v[1] con v[n-2]… hasta la mitad.",
                "Intercanvia v[0] amb v[n-1], v[1] amb v[n-2]… fins a la meitat.",
                "Swap v[0] with v[n-1], v[1] with v[n-2]… up to the middle.",
            ),
            L(
                "Para intercambiar necesitas una caja auxiliar: aux = a; a = b; b = aux;",
                "Per intercanviar necessites una capsa auxiliar: aux = a; a = b; b = aux;",
                "To swap you need a helper box: aux = a; a = b; b = aux;",
            ),
            L(
                "Escribe el espacio antes de cada número menos el primero.",
                "Escriu l'espai abans de cada número menys el primer.",
                "Print the space before every number except the first.",
            ),
        ],
    ),
    Exercise(
        slug="arr-ordenar",
        course=COURSE,
        level=5,
        lang="c",
        minutes=25,
        title=L("Ordenar a mano (burbuja)", "Ordenar a mà (bombolla)", "Sorting by hand (bubble)"),
        statement=L(
            "Lee n (1 a 100) y n enteros y muéstralos ordenados de menor a mayor, separados por espacios. Hazlo tú con el método de la burbuja: no se puede usar sort().",
            "Llegeix n (1 a 100) i n enters i mostra'ls ordenats de més petit a més gran, separats per espais. Fes-ho tu amb el mètode de la bombolla: no es pot fer servir sort().",
            "Read n (1 to 100) and n integers and print them sorted from smallest to largest, separated by spaces. Do it yourself with bubble sort: sort() is not allowed.",
        ),
        objectives=[
            L("Anidar dos bucles.", "Niar dos bucles.", "Nest two loops."),
            L(
                "Comparar vecinos e intercambiarlos.",
                "Comparar veïns i intercanviar-los.",
                "Compare neighbours and swap them.",
            ),
        ],
        concepts=["array", "nested-loops", "sorting"],
        starter=HEAD + READ_N + "    \n    return 0;\n}\n",
        solution=HEAD
        + READ_N
        + '    for (int pasada = 0; pasada < n - 1; pasada++) {\n        for (int i = 0; i < n - 1 - pasada; i++) {\n            if (v[i] > v[i + 1]) {\n                int aux = v[i];\n                v[i] = v[i + 1];\n                v[i + 1] = aux;\n            }\n        }\n    }\n    for (int i = 0; i < n; i++) {\n        if (i > 0) {\n            printf(" ");\n        }\n        printf("%d", v[i]);\n    }\n    printf("\\n");\n    return 0;\n}\n',
        inputs=["5\n4 1 5 2 3", "1\n9", "6\n3 3 -1 0 10 3", "4\n4 3 2 1"],
        requirements=[
            R(
                "nested",
                "uses",
                L("Usa dos bucles for", "Fa servir dos bucles for", "Uses two for loops"),
                node="for",
                min=3,
            ),
            R("nosort", "forbids", L("No usa sort()", "No fa servir sort()", "Doesn't use sort()"), name="sort"),
        ],
        hints=[
            L(
                "En cada pasada, compara cada pareja de vecinos v[i] y v[i+1].",
                "A cada passada, compara cada parella de veïns v[i] i v[i+1].",
                "In every pass, compare each pair of neighbours v[i] and v[i+1].",
            ),
            L(
                "Si están al revés (v[i] > v[i+1]), intercámbialos: el mayor «sube» como una burbuja.",
                "Si estan al revés (v[i] > v[i+1]), intercanvia'ls: el més gran «puja» com una bombolla.",
                "If they're the wrong way round (v[i] > v[i+1]), swap them: the largest «bubbles up».",
            ),
            L(
                "Con n - 1 pasadas seguro que queda ordenado.",
                "Amb n - 1 passades segur que queda ordenat.",
                "n - 1 passes are always enough.",
            ),
        ],
    ),
    Exercise(
        slug="arr-moda",
        course=COURSE,
        level=6,
        lang="c",
        minutes=30,
        title=L("La moda del taller", "La moda del taller", "The workshop mode"),
        statement=L(
            "Lee n (1 a 100) y n enteros entre 0 y 100. Muestra la moda (el valor que más se repite; si hay empate, el menor) y cuántas veces aparece:\nModa: X\nVeces: N",
            "Llegeix n (1 a 100) i n enters entre 0 i 100. Mostra la moda (el valor que més es repeteix; si hi ha empat, el més petit) i quantes vegades apareix:\nModa: X\nVeces: N",
            "Read n (1 to 100) and n integers from 0 to 100. Print the mode (the most repeated value; on a tie, the smallest) and how many times it appears:\nModa: X\nVeces: N",
        ),
        objectives=[
            L(
                "Usar un array como contador (histograma).",
                "Fer servir un array com a comptador (histograma).",
                "Use an array as a counter (histogram).",
            ),
            L("Resolver empates con cuidado.", "Resoldre empats amb cura.", "Handle ties carefully."),
        ],
        concepts=["array", "histogram"],
        starter=HEAD + READ_N + "    int veces[101] = {0};\n    \n    return 0;\n}\n",
        solution=HEAD
        + READ_N
        + '    int veces[101] = {0};\n    for (int i = 0; i < n; i++) {\n        veces[v[i]]++;\n    }\n    int moda = 0;\n    for (int x = 1; x <= 100; x++) {\n        if (veces[x] > veces[moda]) {\n            moda = x;\n        }\n    }\n    printf("Moda: %d\\n", moda);\n    printf("Veces: %d\\n", veces[moda]);\n    return 0;\n}\n',
        inputs=["7\n3 5 3 8 5 3 1", "1\n100", "4\n9 2 9 2", "6\n0 0 0 1 1 1"],
        requirements=[R("array", "array", L("Usa arrays", "Fa servir arrays", "Uses arrays"))],
        hints=[
            L(
                "veces[x] puede guardar cuántas veces ha salido el valor x.",
                "veces[x] pot desar quantes vegades ha sortit el valor x.",
                "veces[x] can store how many times the value x appeared.",
            ),
            L(
                "Por cada número leído haz veces[v[i]]++.",
                "Per cada número llegit fes veces[v[i]]++.",
                "For every number read do veces[v[i]]++.",
            ),
            L(
                "Recorre los valores de menor a mayor y cambia la moda solo con >: así un empate se queda con el menor.",
                "Recorre els valors de més petit a més gran i canvia la moda només amb >: així un empat es queda amb el més petit.",
                "Walk the values from smallest to largest and only change the mode with >: a tie keeps the smallest.",
            ),
        ],
    ),
]
