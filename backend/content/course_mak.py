"""k-mak · Depuración en C: every starter program is almost right. Read it, find the bugs,
fix them without starting from scratch.
"""

from backend.content.base import Exercise, L, R

COURSE = "k-mak"

EXERCISES = [
    Exercise(
        slug="mak-puntoycoma",
        course=COURSE,
        level=1,
        lang="c",
        minutes=8,
        title=L("El punto y coma perdido", "El punt i coma perdut", "The missing semicolon"),
        statement=L(
            "Este programa debería leer dos enteros y mostrar «Suma: S», pero no compila y además la salida no salta de línea. Arréglalo.",
            "Aquest programa hauria de llegir dos enters i mostrar «Suma: S», però no compila i a més la sortida no salta de línia. Arregla'l.",
            "This program should read two integers and print «Suma: S», but it doesn't compile and the output doesn't end the line. Fix it.",
        ),
        objectives=[
            L(
                "Leer los errores del compilador y encontrar la línea.",
                "Llegir els errors del compilador i trobar la línia.",
                "Read compiler errors and find the line.",
            ),
            L(
                "Recordar que cada instrucción acaba en ;",
                "Recordar que cada instrucció acaba en ;",
                "Remember every statement ends with ;",
            ),
        ],
        concepts=["syntax", "debugging"],
        starter='#include <stdio.h>\n\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b)\n    printf("Suma: %d", a + b);\n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    printf("Suma: %d\\n", a + b);\n    return 0;\n}\n',
        inputs=["2 3", "-5 5", "100 250"],
        hints=[
            L(
                "Pulsa Ejecutar y mira la línea que marca el error: el compilador avisa en la línea donde falta algo.",
                "Prem Executar i mira la línia que marca l'error: el compilador avisa a la línia on falta alguna cosa.",
                "Press Run and look at the line the error points to: the compiler flags the line where something's missing.",
            ),
            L(
                "A la línea del scanf le falta el ; final.",
                "A la línia del scanf li falta el ; final.",
                "The scanf line is missing its final ;.",
            ),
            L(
                "La salida tiene que acabar en salto de línea: añade \\n al texto del printf.",
                "La sortida ha d'acabar en salt de línia: afegeix \\n al text del printf.",
                "The output must end with a line break: add \\n to the printf text.",
            ),
        ],
    ),
    Exercise(
        slug="mak-ampersand",
        course=COURSE,
        level=2,
        lang="c",
        minutes=12,
        title=L("El & olvidado", "El & oblidat", "The forgotten &"),
        statement=L(
            "El programa lee el ancho y el largo de una manta (con decimales) y debería mostrar «Área: A m2» con dos decimales. Tiene dos errores clásicos de scanf. Encuéntralos y arréglalos.",
            "El programa llegeix l'amplada i la llargada d'una manta (amb decimals) i hauria de mostrar «Área: A m2» amb dos decimals. Té dos errors clàssics de scanf. Troba'ls i arregla'ls.",
            "The program reads the width and length of a blanket (with decimals) and should print «Área: A m2» with two decimals. It has two classic scanf bugs. Find and fix them.",
        ),
        objectives=[
            L(
                "Entender por qué scanf necesita &.",
                "Entendre per què scanf necessita &.",
                "Understand why scanf needs &.",
            ),
            L("Usar %lf para leer double.", "Fer servir %lf per llegir double.", "Use %lf to read a double."),
        ],
        concepts=["scanf", "double", "debugging"],
        starter='#include <stdio.h>\n\nint main() {\n    double ancho, largo;\n    scanf("%f %lf", &ancho, largo);\n    printf("Área: %.2f m2\\n", ancho * largo);\n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint main() {\n    double ancho, largo;\n    scanf("%lf %lf", &ancho, &largo);\n    printf("Área: %.2f m2\\n", ancho * largo);\n    return 0;\n}\n',
        inputs=["1.5 2", "0.75 0.75", "3 4.2"],
        hints=[
            L(
                "Mira los avisos del compilador en la línea del scanf: hay dos.",
                "Mira els avisos del compilador a la línia del scanf: n'hi ha dos.",
                "Look at the compiler messages on the scanf line: there are two.",
            ),
            L(
                "scanf necesita la dirección de cada variable: &largo, no largo.",
                "scanf necessita l'adreça de cada variable: &largo, no largo.",
                "scanf needs each variable's address: &largo, not largo.",
            ),
            L(
                "Un double se lee con %lf; %f es para float.",
                "Un double es llegeix amb %lf; %f és per a float.",
                "A double is read with %lf; %f is for float.",
            ),
        ],
    ),
    Exercise(
        slug="mak-offbyone",
        course=COURSE,
        level=3,
        lang="c",
        minutes=15,
        title=L("Uno de menos", "Un de menys", "Off by one"),
        statement=L(
            "Debería sumar los números del 1 al n (incluido) y mostrar «Suma: S» y «Media: M» (dos decimales). Compila, pero da resultados incorrectos. Hay dos errores de lógica.",
            "Hauria de sumar els números de l'1 al n (inclòs) i mostrar «Suma: S» i «Media: M» (dos decimals). Compila, però dona resultats incorrectes. Hi ha dos errors de lògica.",
            "It should add the numbers from 1 to n (inclusive) and print «Suma: S» and «Media: M» (two decimals). It compiles but gives wrong results. There are two logic bugs.",
        ),
        objectives=[
            L("Revisar los límites de un bucle.", "Revisar els límits d'un bucle.", "Check a loop's limits."),
            L(
                "Detectar la división entera escondida.",
                "Detectar la divisió entera amagada.",
                "Spot the hidden integer division.",
            ),
        ],
        concepts=["for", "division", "debugging"],
        starter='#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    int suma = 0;\n    for (int i = 1; i < n; i++) {\n        suma += i;\n    }\n    double media = suma / n;\n    printf("Suma: %d\\n", suma);\n    printf("Media: %.2f\\n", media);\n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    int suma = 0;\n    for (int i = 1; i <= n; i++) {\n        suma += i;\n    }\n    double media = (double)suma / n;\n    printf("Suma: %d\\n", suma);\n    printf("Media: %.2f\\n", media);\n    return 0;\n}\n',
        inputs=["4", "1", "10", "7"],
        hints=[
            L(
                "Haz una traza con n = 4: ¿qué valores toma i? ¿Llega a sumar el 4?",
                "Fes una traça amb n = 4: quins valors pren i? Arriba a sumar el 4?",
                "Trace it with n = 4: which values does i take? Does it ever add 4?",
            ),
            L(
                "Para incluir n, la condición tiene que ser i <= n.",
                "Per incloure n, la condició ha de ser i <= n.",
                "To include n, the condition must be i <= n.",
            ),
            L(
                "suma / n divide dos int: el resultado ya pierde los decimales. Convierte uno: (double)suma / n.",
                "suma / n divideix dos int: el resultat ja perd els decimals. Converteix-ne un: (double)suma / n.",
                "suma / n divides two ints: the decimals are already lost. Convert one: (double)suma / n.",
            ),
        ],
    ),
    Exercise(
        slug="mak-maximo",
        course=COURSE,
        level=4,
        lang="c",
        minutes=20,
        title=L("El máximo que no era", "El màxim que no ho era", "The maximum that wasn't"),
        statement=L(
            "Lee n (1 ≤ n ≤ 50) y n enteros, y debería mostrar «Máximo: M en la posición P» (posiciones desde 0; si se repite, la primera). Falla con números negativos y a veces se sale del array. Arréglalo.",
            "Llegeix n (1 ≤ n ≤ 50) i n enters, i hauria de mostrar «Máximo: M en la posición P» (posicions des de 0; si es repeteix, la primera). Falla amb nombres negatius i de vegades se surt de l'array. Arregla'l.",
            "It reads n (1 ≤ n ≤ 50) and n integers and should print «Máximo: M en la posición P» (positions from 0; if repeated, the first). It fails with negative numbers and sometimes goes outside the array. Fix it.",
        ),
        objectives=[
            L(
                "No suponer valores iniciales que no son válidos para todos los casos.",
                "No suposar valors inicials que no són vàlids per a tots els casos.",
                "Don't assume starting values that aren't valid for every case.",
            ),
            L(
                "Recorrer un array sin pasarse del último índice.",
                "Recórrer un array sense passar-se de l'últim índex.",
                "Traverse an array without going past the last index.",
            ),
        ],
        concepts=["array", "for", "max", "debugging"],
        starter='#include <stdio.h>\n\nint main() {\n    int n, v[50];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n    int maximo = 0;\n    int pos = 0;\n    for (int i = 0; i <= n; i++) {\n        if (v[i] > maximo) {\n            maximo = v[i];\n            pos = i;\n        }\n    }\n    printf("Máximo: %d en la posición %d\\n", maximo, pos);\n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint main() {\n    int n, v[50];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n    int maximo = v[0];\n    int pos = 0;\n    for (int i = 1; i < n; i++) {\n        if (v[i] > maximo) {\n            maximo = v[i];\n            pos = i;\n        }\n    }\n    printf("Máximo: %d en la posición %d\\n", maximo, pos);\n    return 0;\n}\n',
        inputs=[
            "5\n3 9 2 9 1",
            "3\n-7 -2 -5",
            "1\n42",
            "4\n0 -1 0 -3",
            "50\n" + " ".join(str((i * 37) % 101 - 50) for i in range(50)),
        ],
        requirements=[R("array", "array", L("Usa el array", "Fa servir l'array", "Uses the array"))],
        hints=[
            L(
                "Si todos los números son negativos, ¿alguno es mayor que 0? Por eso falla.",
                "Si tots els números són negatius, n'hi ha algun de més gran que 0? Per això falla.",
                "If all numbers are negative, is any greater than 0? That's why it fails.",
            ),
            L(
                "Empieza con maximo = v[0] y pos = 0: el primer elemento es el mejor candidato inicial.",
                "Comença amb maximo = v[0] i pos = 0: el primer element és el millor candidat inicial.",
                "Start with maximo = v[0] and pos = 0: the first element is the best initial candidate.",
            ),
            L(
                "Las posiciones válidas van de 0 a n − 1: la condición del bucle es i < n, no i <= n.",
                "Les posicions vàlides van de 0 a n − 1: la condició del bucle és i < n, no i <= n.",
                "Valid positions go from 0 to n − 1: the loop condition is i < n, not i <= n.",
            ),
        ],
    ),
    Exercise(
        slug="mak-factorial",
        course=COURSE,
        level=5,
        lang="c",
        minutes=25,
        title=L("El factorial que se desborda", "El factorial que es desborda", "The overflowing factorial"),
        statement=L(
            "Lee n y muestra «n! = F». Funciona hasta 12, pero a partir de 13 da números absurdos, y con negativos no avisa. Corrige el programa para que funcione hasta 20 y muestre «Error: n negativo» si n < 0. La función factorial debe seguir siendo recursiva.",
            "Llegeix n i mostra «n! = F». Funciona fins a 12, però a partir de 13 dona números absurds, i amb negatius no avisa. Corregeix el programa perquè funcioni fins a 20 i mostri «Error: n negativo» si n < 0. La funció factorial ha de continuar sent recursiva.",
            "It reads n and prints «n! = F». It works up to 12, but from 13 on it prints nonsense, and it doesn't complain about negatives. Fix it so it works up to 20 and prints «Error: n negativo» when n < 0. The factorial function must stay recursive.",
        ),
        objectives=[
            L("Entender el desbordamiento de int.", "Entendre el desbordament d'int.", "Understand int overflow."),
            L(
                "Cambiar el tipo y su formato (long long y %lld).",
                "Canviar el tipus i el seu format (long long i %lld).",
                "Change the type and its format (long long and %lld).",
            ),
            L(
                "Mantener una recursión con caso base.",
                "Mantenir una recursió amb cas base.",
                "Keep a recursion with a base case.",
            ),
        ],
        concepts=["recursion", "long long", "overflow", "debugging"],
        starter='#include <stdio.h>\n\nint factorial(int n) {\n    if (n <= 1) {\n        return 1;\n    }\n    return n * factorial(n - 1);\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    printf("%d! = %d\\n", n, factorial(n));\n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nlong long factorial(int n) {\n    if (n <= 1) {\n        return 1;\n    }\n    return n * factorial(n - 1);\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    if (n < 0) {\n        printf("Error: n negativo\\n");\n        return 0;\n    }\n    printf("%d! = %lld\\n", n, factorial(n));\n    return 0;\n}\n',
        inputs=["5", "13", "0", "-2", "20"],
        requirements=[
            R(
                "rec",
                "recursion",
                L(
                    "La función sigue siendo recursiva",
                    "La funció continua sent recursiva",
                    "The function is still recursive",
                ),
            )
        ],
        hints=[
            L(
                "Un int llega hasta unos 2 100 millones; 13! = 6 227 020 800 ya no cabe.",
                "Un int arriba fins a uns 2.100 milions; 13! = 6.227.020.800 ja no hi cap.",
                "An int goes up to about 2.1 billion; 13! = 6,227,020,800 no longer fits.",
            ),
            L(
                "Cambia el tipo que devuelve la función a long long, y en printf usa %lld para mostrarlo.",
                "Canvia el tipus que retorna la funció a long long, i a printf fes servir %lld per mostrar-lo.",
                "Change the function's return type to long long and use %lld in printf.",
            ),
            L(
                "Antes de llamar a factorial, comprueba si n < 0 y muestra el error.",
                "Abans de cridar factorial, comprova si n < 0 i mostra l'error.",
                "Before calling factorial, check whether n < 0 and print the error.",
            ),
        ],
    ),
    Exercise(
        slug="mak-binaria",
        course=COURSE,
        level=6,
        lang="c",
        minutes=40,
        title=L("La búsqueda binaria rota", "La cerca binària trencada", "The broken binary search"),
        statement=L(
            "La primera línea tiene n (1 ≤ n ≤ 100) y después n enteros ordenados de menor a mayor (sin repetir). Luego vienen consultas hasta el final de la entrada. Para cada consulta muestra la posición (desde 0) donde está, o -1 si no está.\nLa función buscar tiene tres errores: a veces no termina, a veces no encuentra el primero o el último y a veces se sale del array. Arréglala sin cambiar el algoritmo: tiene que seguir siendo búsqueda binaria.",
            "La primera línia té n (1 ≤ n ≤ 100) i després n enters ordenats de menor a major (sense repetir). Després vénen consultes fins al final de l'entrada. Per a cada consulta mostra la posició (des de 0) on és, o -1 si no hi és.\nLa funció buscar té tres errors: de vegades no acaba, de vegades no troba el primer o l'últim i de vegades se surt de l'array. Arregla-la sense canviar l'algorisme: ha de continuar sent cerca binària.",
            "The first line holds n (1 ≤ n ≤ 100) followed by n integers sorted ascending (no repeats). Then come queries until the end of input. For each query print the position (from 0) where it is, or -1 if absent.\nThe buscar function has three bugs: sometimes it never ends, sometimes it misses the first or last element and sometimes it reads outside the array. Fix it without changing the algorithm: it must remain a binary search.",
        ),
        objectives=[
            L(
                "Razonar con invariantes: el valor buscado está entre izq y der.",
                "Raonar amb invariants: el valor buscat és entre izq i der.",
                "Reason with invariants: the value is between izq and der.",
            ),
            L(
                "Elegir bien los límites y cómo se acercan.",
                "Triar bé els límits i com s'apropen.",
                "Choose the bounds and how they move.",
            ),
            L("Probar los casos extremos.", "Provar els casos extrems.", "Test the edge cases."),
        ],
        concepts=["binary-search", "while", "functions", "debugging"],
        starter='#include <stdio.h>\n\nint buscar(int v[], int n, int x) {\n    int izq = 0;\n    int der = n;\n    while (izq < der) {\n        int mitad = (izq + der) / 2;\n        if (v[mitad] == x) {\n            return mitad;\n        } else if (v[mitad] < x) {\n            izq = mitad;\n        } else {\n            der = mitad - 1;\n        }\n    }\n    return -1;\n}\n\nint main() {\n    int n, v[100], x;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n    while (scanf("%d", &x) == 1) {\n        printf("%d\\n", buscar(v, n, x));\n    }\n    return 0;\n}\n',
        solution='#include <stdio.h>\n\nint buscar(int v[], int n, int x) {\n    int izq = 0;\n    int der = n - 1;\n    while (izq <= der) {\n        int mitad = (izq + der) / 2;\n        if (v[mitad] == x) {\n            return mitad;\n        } else if (v[mitad] < x) {\n            izq = mitad + 1;\n        } else {\n            der = mitad - 1;\n        }\n    }\n    return -1;\n}\n\nint main() {\n    int n, v[100], x;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &v[i]);\n    }\n    while (scanf("%d", &x) == 1) {\n        printf("%d\\n", buscar(v, n, x));\n    }\n    return 0;\n}\n',
        inputs=[
            "5\n1 3 5 7 9\n7 1 9 4",
            "1\n42\n42 7",
            "6\n-10 -4 0 8 15 99\n99 -10 100 -11 0",
            "100\n" + " ".join(str(i * 3) for i in range(100)) + "\n0 297 150 151 299",
        ],
        requirements=[
            R(
                "func",
                "function",
                L("Mantiene la función buscar", "Manté la funció buscar", "Keeps the buscar function"),
                name="buscar",
                params=3,
            ),
            R(
                "while",
                "uses",
                L("Sigue usando un bucle while", "Continua fent servir un bucle while", "Still uses a while loop"),
                node=["while"],
                min=2,
            ),
        ],
        hints=[
            L(
                "Haz una traza con v = {1, 3, 5, 7, 9} buscando 9: mira qué índice toma der al principio.",
                "Fes una traça amb v = {1, 3, 5, 7, 9} buscant 9: mira quin índex pren der al principi.",
                "Trace it with v = {1, 3, 5, 7, 9} looking for 9: check which index der starts at.",
            ),
            L(
                "Si der empieza en n, mitad puede valer n (fuera del array). Empieza en n − 1 y repite mientras izq <= der.",
                "Si der comença a n, mitad pot valer n (fora de l'array). Comença a n − 1 i repeteix mentre izq <= der.",
                "If der starts at n, mitad can be n (outside the array). Start at n − 1 and loop while izq <= der.",
            ),
            L(
                "Si v[mitad] < x, el valor está a la derecha de mitad: izq = mitad + 1 (con izq = mitad puede no terminar nunca).",
                "Si v[mitad] < x, el valor és a la dreta de mitad: izq = mitad + 1 (amb izq = mitad pot no acabar mai).",
                "If v[mitad] < x the value is right of mitad: izq = mitad + 1 (with izq = mitad it may never end).",
            ),
        ],
    ),
]
