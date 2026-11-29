"""k-py · Python desde cero: print, input, conditions, range loops, lists and functions."""

from backend.content.base import Exercise, L, R

COURSE = "k-py"

EXERCISES = [
    Exercise(
        slug="py-hola",
        course=COURSE,
        level=1,
        lang="py",
        minutes=6,
        title=L("Hola, Python", "Hola, Python", "Hello, Python"),
        statement=L(
            "Muestra exactamente estas dos líneas:\n¡Hola, mundo!\nMe llamo MichiCode",
            "Mostra exactament aquestes dues línies:\n¡Hola, mundo!\nMe llamo MichiCode",
            "Print exactly these two lines:\n¡Hola, mundo!\nMe llamo MichiCode",
        ),
        objectives=[
            L("Usar print.", "Fer servir print.", "Use print."),
            L("En Python no hace falta punto y coma.", "En Python no cal punt i coma.", "Python needs no semicolons."),
        ],
        concepts=["print"],
        starter="# Escribe tu programa aquí\n",
        solution='print("¡Hola, mundo!")\nprint("Me llamo MichiCode")\n',
        inputs=["", "sin entrada"],
        visible=1,
        requirements=[R("print", "uses", L("Usa print", "Fa servir print", "Uses print"), node="print", min=2)],
        hints=[
            L("Cada print escribe una línea.", "Cada print escriu una línia.", "Each print writes one line."),
            L(
                'El texto va entre comillas: print("¡Hola, mundo!")',
                'El text va entre cometes: print("¡Hola, mundo!")',
                'Text goes in quotes: print("¡Hola, mundo!")',
            ),
            L(
                "En Python las líneas no terminan en ; y la sangría importa.",
                "En Python les línies no acaben en ; i el sagnat importa.",
                "In Python lines don't end with ; and indentation matters.",
            ),
        ],
    ),
    Exercise(
        slug="py-edad",
        course=COURSE,
        level=2,
        lang="py",
        minutes=10,
        title=L("¿Cuántos años cumples?", "Quants anys fas?", "How old will you be?"),
        statement=L(
            "Lee un nombre (primera línea) y un año de nacimiento (segunda línea). Muestra «NOMBRE cumple N años en 2026».",
            "Llegeix un nom (primera línia) i un any de naixement (segona línia). Mostra «NOMBRE cumple N años en 2026».",
            "Read a name (first line) and a birth year (second line). Print «NAME cumple N años en 2026».",
        ),
        objectives=[
            L("Leer con input().", "Llegir amb input().", "Read with input()."),
            L(
                "Convertir texto en número con int().",
                "Convertir text en número amb int().",
                "Turn text into a number with int().",
            ),
        ],
        concepts=["input", "int", "f-string"],
        starter="nombre = input()\n",
        solution='nombre = input()\nanio = int(input())\nprint(f"{nombre} cumple {2026 - anio} años en 2026")\n',
        inputs=["Aina\n2012", "Pol\n2011", "Marta\n1990", "Lucía\n2026"],
        requirements=[
            R("int", "calls", L("Convierte con int()", "Converteix amb int()", "Converts with int()"), name="int")
        ],
        hints=[
            L("input() siempre devuelve texto.", "input() sempre retorna text.", "input() always returns text."),
            L(
                "int(input()) convierte la segunda línea en un número para poder restar.",
                "int(input()) converteix la segona línia en un número per poder restar.",
                "int(input()) turns the second line into a number you can subtract.",
            ),
            L(
                'Con f"{nombre} cumple {2026 - anio} años en 2026" juntas texto y valores.',
                'Amb f"{nombre} cumple {2026 - anio} años en 2026" ajuntes text i valors.',
                'f"{nombre} cumple {2026 - anio} años en 2026" mixes text and values.',
            ),
        ],
    ),
    Exercise(
        slug="py-pares",
        course=COURSE,
        level=3,
        lang="py",
        minutes=14,
        title=L("Pares e impares", "Parells i senars", "Even and odd"),
        statement=L(
            "Lee una línea con números enteros separados por espacios y muestra:\nPares: P\nImpares: I",
            "Llegeix una línia amb nombres enters separats per espais i mostra:\nPares: P\nImpares: I",
            "Read a line of integers separated by spaces and print:\nPares: P\nImpares: I",
        ),
        objectives=[
            L("Separar una línea con split().", "Separar una línia amb split().", "Split a line with split()."),
            L("Recorrer una lista con for.", "Recórrer una llista amb for.", "Walk a list with for."),
        ],
        concepts=["split", "for", "modulo"],
        starter="numeros = input().split()\n",
        solution='numeros = input().split()\npares = 0\nimpares = 0\nfor n in numeros:\n    if int(n) % 2 == 0:\n        pares += 1\n    else:\n        impares += 1\nprint("Pares:", pares)\nprint("Impares:", impares)\n',
        inputs=["1 2 3 4 5", "10", "-3 -4 7", "0 0 1"],
        requirements=[
            R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop")),
            R("mod", "operator", L("Usa %", "Fa servir %", "Uses %"), op="%"),
        ],
        hints=[
            L(
                "input().split() te da una lista de textos: ['1', '2', '3'].",
                "input().split() et dona una llista de textos: ['1', '2', '3'].",
                "input().split() gives you a list of texts: ['1', '2', '3'].",
            ),
            L(
                "for n in numeros: recorre la lista; usa int(n) para el número.",
                "for n in numeros: recorre la llista; fes servir int(n) per al número.",
                "for n in numeros: walks the list; use int(n) for the number.",
            ),
            L(
                'Un número es par si int(n) % 2 == 0. Con print("Pares:", pares) se pone el espacio solo.',
                'Un número és parell si int(n) % 2 == 0. Amb print("Pares:", pares) l\'espai es posa sol.',
                'A number is even if int(n) % 2 == 0. print("Pares:", pares) adds the space for you.',
            ),
        ],
    ),
    Exercise(
        slug="py-tabla",
        course=COURSE,
        level=4,
        lang="py",
        minutes=14,
        title=L("La tabla del gato", "La taula del gat", "The cat's times table"),
        statement=L(
            "Lee un número n y muestra su tabla de multiplicar del 1 al 10, una línea por resultado: «n x i = r».",
            "Llegeix un número n i mostra'n la taula de multiplicar de l'1 al 10, una línia per resultat: «n x i = r».",
            "Read a number n and print its times table from 1 to 10, one line per result: «n x i = r».",
        ),
        objectives=[
            L("Usar for con range().", "Fer servir for amb range().", "Use for with range()."),
            L(
                "Entender que range no incluye el final.",
                "Entendre que range no inclou el final.",
                "Understand that range excludes the end.",
            ),
        ],
        concepts=["range", "for"],
        starter="n = int(input())\n",
        solution='n = int(input())\nfor i in range(1, 11):\n    print(f"{n} x {i} = {n * i}")\n',
        inputs=["7", "1", "12", "0"],
        requirements=[
            R(
                "range",
                "uses",
                L("Usa for con range", "Fa servir for amb range", "Uses for with range"),
                node="forrange",
            )
        ],
        hints=[
            L(
                "range(1, 11) da 1, 2, …, 10: el 11 no se incluye.",
                "range(1, 11) dona 1, 2, …, 10: l'11 no s'inclou.",
                "range(1, 11) gives 1, 2, …, 10: 11 is not included.",
            ),
            L(
                "Dentro del for, la variable i va cambiando en cada vuelta.",
                "Dins del for, la variable i va canviant a cada volta.",
                "Inside the for, i changes on every turn.",
            ),
            L(
                "Las líneas de dentro del bucle van con sangría (4 espacios).",
                "Les línies de dins del bucle van amb sagnat (4 espais).",
                "Lines inside the loop are indented (4 spaces).",
            ),
        ],
    ),
    Exercise(
        slug="py-media",
        course=COURSE,
        level=5,
        lang="py",
        minutes=20,
        title=L("La función media", "La funció mitjana", "The mean function"),
        statement=L(
            "Escribe la función media(lista) que devuelva la media de una lista de números. Lee una línea de números enteros y muestra:\nMedia: X.XX\nMáximo: M\nSin usar las funciones sum() ni max().",
            "Escriu la funció media(lista) que retorni la mitjana d'una llista de números. Llegeix una línia de nombres enters i mostra:\nMedia: X.XX\nMáximo: M\nSense fer servir les funcions sum() ni max().",
            "Write the function media(lista) returning the mean of a list of numbers. Read a line of integers and print:\nMedia: X.XX\nMáximo: M\nWithout using sum() or max().",
        ),
        objectives=[
            L(
                "Definir funciones con def y return.",
                "Definir funcions amb def i return.",
                "Define functions with def and return.",
            ),
            L(
                "Acumular y buscar el máximo a mano.",
                "Acumular i buscar el màxim a mà.",
                "Accumulate and find the maximum by hand.",
            ),
        ],
        concepts=["def", "list", "loop"],
        starter="def media(lista):\n    pass\n\n\nnumeros = []\n",
        solution='def media(lista):\n    total = 0\n    for x in lista:\n        total += x\n    return total / len(lista)\n\n\nnumeros = []\nfor parte in input().split():\n    numeros.append(int(parte))\nmaximo = numeros[0]\nfor x in numeros:\n    if x > maximo:\n        maximo = x\nprint(f"Media: {media(numeros):.2f}")\nprint("Máximo:", maximo)\n',
        inputs=["4 8 15 16 23 42", "5", "-1 -5 -3", "10 10 9"],
        requirements=[
            R(
                "func",
                "function",
                L("Define media(lista)", "Defineix media(lista)", "Defines media(lista)"),
                name="media",
                params=1,
            ),
            R("nosum", "forbids", L("No usa sum()", "No fa servir sum()", "Doesn't use sum()"), name="sum"),
            R("nomax", "forbids", L("No usa max()", "No fa servir max()", "Doesn't use max()"), name="max"),
        ],
        hints=[
            L(
                "En media, suma los elementos en una variable total y devuelve total / len(lista).",
                "A media, suma els elements en una variable total i retorna total / len(lista).",
                "In media, add the items into total and return total / len(lista).",
            ),
            L(
                "Para leer la lista: recorre input().split() y haz numeros.append(int(parte)).",
                "Per llegir la llista: recorre input().split() i fes numeros.append(int(parte)).",
                "To read the list: walk input().split() and do numeros.append(int(parte)).",
            ),
            L(
                'f"{media(numeros):.2f}" muestra dos decimales.',
                'f"{media(numeros):.2f}" mostra dos decimals.',
                'f"{media(numeros):.2f}" prints two decimals.',
            ),
        ],
    ),
    Exercise(
        slug="py-primos",
        course=COURSE,
        level=6,
        lang="py",
        minutes=28,
        title=L("La criba del gato", "El garbell del gat", "The cat's sieve"),
        statement=L(
            "Escribe la función es_primo(n) que devuelva True o False. Lee n (2 a 500) y muestra todos los primos hasta n separados por espacios y después «Total: K».",
            "Escriu la funció es_primo(n) que retorni True o False. Llegeix n (2 a 500) i mostra tots els primers fins a n separats per espais i després «Total: K».",
            "Write the function es_primo(n) returning True or False. Read n (2 to 500) and print every prime up to n separated by spaces, then «Total: K».",
        ),
        objectives=[
            L(
                "Funciones que devuelven True / False.",
                "Funcions que retornen True / False.",
                "Functions returning True / False.",
            ),
            L("Construir una lista de resultados.", "Construir una llista de resultats.", "Build a list of results."),
        ],
        concepts=["def", "bool", "list"],
        starter="def es_primo(n):\n    pass\n\n\nn = int(input())\n",
        solution='def es_primo(n):\n    if n < 2:\n        return False\n    d = 2\n    while d * d <= n:\n        if n % d == 0:\n            return False\n        d += 1\n    return True\n\n\nn = int(input())\nprimos = []\nfor x in range(2, n + 1):\n    if es_primo(x):\n        primos.append(str(x))\nprint(" ".join(primos))\nprint("Total:", len(primos))\n',
        inputs=["10", "2", "30", "100"],
        requirements=[
            R(
                "func",
                "function",
                L("Define es_primo(n)", "Defineix es_primo(n)", "Defines es_primo(n)"),
                name="es_primo",
                params=1,
            )
        ],
        hints=[
            L(
                "En es_primo: si algún d entre 2 y la raíz de n divide a n, no es primo.",
                "A es_primo: si algun d entre 2 i l'arrel de n divideix n, no és primer.",
                "In es_primo: if some d between 2 and the square root of n divides n, it isn't prime.",
            ),
            L(
                "Guarda los primos como texto (str(x)) en una lista.",
                "Desa els primers com a text (str(x)) en una llista.",
                "Store the primes as text (str(x)) in a list.",
            ),
            L(
                '" ".join(primos) los junta separados por espacios; len(primos) los cuenta.',
                '" ".join(primos) els ajunta separats per espais; len(primos) els compta.',
                '" ".join(primos) joins them with spaces; len(primos) counts them.',
            ),
        ],
    ),
]
