"""k-js · JavaScript desde cero: console.log, prompt, conditions, loops, arrays and functions.

Input is read line by line with prompt() (in the editor it reads the "keyboard input" box)."""

from backend.content.base import Exercise, L, R

COURSE = "k-js"

EXERCISES = [
    Exercise(
        slug="js-hola",
        course=COURSE,
        level=1,
        lang="js",
        minutes=6,
        title=L("Hola, JavaScript", "Hola, JavaScript", "Hello, JavaScript"),
        statement=L(
            "Muestra exactamente estas dos líneas:\n¡Hola, mundo!\nJavaScript mueve la web",
            "Mostra exactament aquestes dues línies:\n¡Hola, mundo!\nJavaScript mueve la web",
            "Print exactly these two lines:\n¡Hola, mundo!\nJavaScript mueve la web",
        ),
        objectives=[
            L("Usar console.log.", "Fer servir console.log.", "Use console.log."),
            L("Terminar cada instrucción en ;", "Acabar cada instrucció en ;", "End every instruction with ;"),
        ],
        concepts=["console.log"],
        starter="// Escribe tu programa aquí\n",
        solution='console.log("¡Hola, mundo!");\nconsole.log("JavaScript mueve la web");\n',
        inputs=["", "sin entrada"],
        visible=1,
        requirements=[
            R("print", "uses", L("Usa console.log", "Fa servir console.log", "Uses console.log"), node="print", min=2)
        ],
        hints=[
            L(
                'console.log("texto"); muestra una línea.',
                'console.log("text"); mostra una línia.',
                'console.log("text"); prints a line.',
            ),
            L("Una línea por cada console.log.", "Una línia per cada console.log.", "One line per console.log."),
            L(
                "Acaba cada instrucción con punto y coma.",
                "Acaba cada instrucció amb punt i coma.",
                "End each instruction with a semicolon.",
            ),
        ],
    ),
    Exercise(
        slug="js-precio",
        course=COURSE,
        level=2,
        lang="js",
        minutes=10,
        title=L("La caja de la mercería", "La caixa de la merceria", "The haberdashery till"),
        statement=L(
            "Lee el precio de un ovillo (primera línea, con decimales) y cuántos se compran (segunda línea). Muestra «Total: X.XX €».",
            "Llegeix el preu d'un cabdell (primera línia, amb decimals) i quants se'n compren (segona línia). Mostra «Total: X.XX €».",
            "Read the price of a yarn ball (first line, with decimals) and how many are bought (second line). Print «Total: X.XX €».",
        ),
        objectives=[
            L(
                "Leer con prompt() y convertir con Number().",
                "Llegir amb prompt() i convertir amb Number().",
                "Read with prompt() and convert with Number().",
            ),
            L("Redondear con toFixed(2).", "Arrodonir amb toFixed(2).", "Round with toFixed(2)."),
        ],
        concepts=["prompt", "Number", "toFixed"],
        starter="const precio = Number(prompt());\n",
        solution='const precio = Number(prompt());\nconst cantidad = Number(prompt());\nconst total = precio * cantidad;\nconsole.log("Total: " + total.toFixed(2) + " €");\n',
        inputs=["2.5\n4", "3.99\n1", "1.25\n10", "0.1\n3"],
        requirements=[
            R(
                "number",
                "calls",
                L("Convierte con Number()", "Converteix amb Number()", "Converts with Number()"),
                name="Number",
            )
        ],
        hints=[
            L(
                "prompt() devuelve texto: Number(prompt()) lo convierte en número.",
                "prompt() retorna text: Number(prompt()) el converteix en número.",
                "prompt() returns text: Number(prompt()) turns it into a number.",
            ),
            L(
                "total.toFixed(2) da el número con dos decimales (como texto).",
                "total.toFixed(2) dona el número amb dos decimals (com a text).",
                "total.toFixed(2) gives the number with two decimals (as text).",
            ),
            L(
                'Con + juntas textos: "Total: " + … + " €".',
                'Amb + ajuntes textos: "Total: " + … + " €".',
                '+ joins texts: "Total: " + … + " €".',
            ),
        ],
    ),
    Exercise(
        slug="js-notas",
        course=COURSE,
        level=3,
        lang="js",
        minutes=12,
        title=L("Boletín de notas", "Butlletí de notes", "Report card"),
        statement=L(
            "Lee una nota (0 a 10, puede tener decimales) y muestra: menos de 5 → Suspenso, menos de 7 → Aprobado, menos de 9 → Notable, y si no → Sobresaliente.",
            "Llegeix una nota (0 a 10, pot tenir decimals) i mostra: menys de 5 → Suspenso, menys de 7 → Aprobado, menys de 9 → Notable, i si no → Sobresaliente.",
            "Read a grade (0 to 10, may have decimals) and print: below 5 → Suspenso, below 7 → Aprobado, below 9 → Notable, otherwise → Sobresaliente.",
        ),
        objectives=[
            L("Encadenar if / else if / else.", "Encadenar if / else if / else.", "Chain if / else if / else."),
            L("Ordenar las condiciones.", "Ordenar les condicions.", "Order the conditions."),
        ],
        concepts=["if", "else-if"],
        starter="const nota = Number(prompt());\n",
        solution='const nota = Number(prompt());\nif (nota < 5) {\n  console.log("Suspenso");\n} else if (nota < 7) {\n  console.log("Aprobado");\n} else if (nota < 9) {\n  console.log("Notable");\n} else {\n  console.log("Sobresaliente");\n}\n',
        inputs=["4.9", "5", "8.5", "10", "6.99"],
        requirements=[R("if", "uses", L("Usa if / else if", "Fa servir if / else if", "Uses if / else if"), node="if")],
        hints=[
            L(
                "Pregunta de menor a mayor: primero nota < 5.",
                "Pregunta de més petit a més gran: primer nota < 5.",
                "Ask from smallest to largest: first nota < 5.",
            ),
            L(
                "Cada else if solo se mira si los anteriores eran falsos.",
                "Cada else if només es mira si els anteriors eren falsos.",
                "Each else if is only checked if the previous ones were false.",
            ),
            L(
                "El último caso va en un else, sin condición.",
                "L'últim cas va en un else, sense condició.",
                "The last case goes in an else, with no condition.",
            ),
        ],
    ),
    Exercise(
        slug="js-cuenta",
        course=COURSE,
        level=4,
        lang="js",
        minutes=12,
        title=L("Cuenta atrás", "Compte enrere", "Countdown"),
        statement=L(
            "Lee un número n (1 a 50) y muestra la cuenta atrás desde n hasta 1, un número por línea, y al final «¡Despegue!».",
            "Llegeix un número n (1 a 50) i mostra el compte enrere des de n fins a 1, un número per línia, i al final «¡Despegue!».",
            "Read a number n (1 to 50) and print the countdown from n to 1, one number per line, and then «¡Despegue!».",
        ),
        objectives=[
            L("Usar un bucle for que baja.", "Fer servir un bucle for que baixa.", "Use a for loop that goes down."),
            L("Usar i-- para restar.", "Fer servir i-- per restar.", "Use i-- to subtract."),
        ],
        concepts=["for", "loop"],
        starter="const n = Number(prompt());\n",
        solution='const n = Number(prompt());\nfor (let i = n; i >= 1; i--) {\n  console.log(i);\n}\nconsole.log("¡Despegue!");\n',
        inputs=["5", "1", "10", "3"],
        requirements=[R("loop", "loop", L("Usa un bucle", "Fa servir un bucle", "Uses a loop"))],
        hints=[
            L(
                "Empieza en let i = n y repite mientras i >= 1.",
                "Comença a let i = n i repeteix mentre i >= 1.",
                "Start at let i = n and repeat while i >= 1.",
            ),
            L(
                "i-- resta uno a i en cada vuelta.",
                "i-- resta u a i a cada volta.",
                "i-- subtracts one from i every turn.",
            ),
            L(
                "«¡Despegue!» va después del bucle, no dentro.",
                "«¡Despegue!» va després del bucle, no a dins.",
                "«¡Despegue!» goes after the loop, not inside.",
            ),
        ],
    ),
    Exercise(
        slug="js-suma",
        course=COURSE,
        level=5,
        lang="js",
        minutes=18,
        title=L("Suma y media de una lista", "Suma i mitjana d'una llista", "Sum and mean of a list"),
        statement=L(
            "Lee una línea con números separados por espacios. Muestra «Suma: S» y «Media: M» con un decimal (toFixed(1)).",
            "Llegeix una línia amb números separats per espais. Mostra «Suma: S» i «Media: M» amb un decimal (toFixed(1)).",
            "Read a line of numbers separated by spaces. Print «Suma: S» and «Media: M» with one decimal (toFixed(1)).",
        ),
        objectives=[
            L('Partir texto con split(" ").', 'Partir text amb split(" ").', 'Split text with split(" ").'),
            L("Recorrer un array con for...of.", "Recórrer un array amb for...of.", "Walk an array with for...of."),
        ],
        concepts=["array", "split", "for-of"],
        starter='const partes = prompt().split(" ");\n',
        solution='const partes = prompt().split(" ");\nlet suma = 0;\nfor (const p of partes) {\n  suma += Number(p);\n}\nconsole.log("Suma: " + suma);\nconsole.log("Media: " + (suma / partes.length).toFixed(1));\n',
        inputs=["1 2 3 4", "10", "2.5 2.5 5", "-4 4 9"],
        requirements=[R("foreach", "uses", L("Usa for...of", "Fa servir for...of", "Uses for...of"), node="foreach")],
        hints=[
            L(
                'prompt().split(" ") da un array de textos.',
                'prompt().split(" ") dona un array de textos.',
                'prompt().split(" ") gives an array of texts.',
            ),
            L(
                "for (const p of partes) recorre cada trozo; súmalo con Number(p).",
                "for (const p of partes) recorre cada tros; suma'l amb Number(p).",
                "for (const p of partes) walks each piece; add it with Number(p).",
            ),
            L(
                "partes.length es cuántos números hay.",
                "partes.length és quants números hi ha.",
                "partes.length is how many numbers there are.",
            ),
        ],
    ),
    Exercise(
        slug="js-fizzbuzz",
        course=COURSE,
        level=6,
        lang="js",
        minutes=22,
        title=L("FizzBuzz gatuno", "FizzBuzz gatuí", "Kitty FizzBuzz"),
        statement=L(
            "Escribe la función fizzbuzz(i) que devuelva «Miau» si i es múltiplo de 3, «Purr» si lo es de 5, «MiauPurr» si lo es de los dos y, si no, el propio número como texto. Lee n y muestra fizzbuzz(1) … fizzbuzz(n), uno por línea.",
            "Escriu la funció fizzbuzz(i) que retorni «Miau» si i és múltiple de 3, «Purr» si ho és de 5, «MiauPurr» si ho és dels dos i, si no, el mateix número com a text. Llegeix n i mostra fizzbuzz(1) … fizzbuzz(n), un per línia.",
            "Write the function fizzbuzz(i) returning «Miau» if i is a multiple of 3, «Purr» if it is of 5, «MiauPurr» if of both and otherwise the number itself as text. Read n and print fizzbuzz(1) … fizzbuzz(n), one per line.",
        ),
        objectives=[
            L(
                "Escribir funciones que devuelven texto.",
                "Escriure funcions que retornen text.",
                "Write functions returning text.",
            ),
            L(
                "Pensar en el orden de las condiciones.",
                "Pensar en l'ordre de les condicions.",
                "Think about the order of conditions.",
            ),
        ],
        concepts=["function", "modulo", "if"],
        starter="function fizzbuzz(i) {\n  \n}\n\nconst n = Number(prompt());\n",
        solution='function fizzbuzz(i) {\n  if (i % 15 === 0) {\n    return "MiauPurr";\n  } else if (i % 3 === 0) {\n    return "Miau";\n  } else if (i % 5 === 0) {\n    return "Purr";\n  }\n  return String(i);\n}\n\nconst n = Number(prompt());\nfor (let i = 1; i <= n; i++) {\n  console.log(fizzbuzz(i));\n}\n',
        inputs=["15", "1", "5", "30"],
        requirements=[
            R(
                "func",
                "function",
                L("Define fizzbuzz(i)", "Defineix fizzbuzz(i)", "Defines fizzbuzz(i)"),
                name="fizzbuzz",
                params=1,
            )
        ],
        hints=[
            L(
                "Comprueba primero el caso de los dos (múltiplo de 15).",
                "Comprova primer el cas dels dos (múltiple de 15).",
                "Check the case of both first (multiple of 15).",
            ),
            L(
                "i % 3 === 0 significa «i es múltiplo de 3».",
                "i % 3 === 0 vol dir «i és múltiple de 3».",
                "i % 3 === 0 means «i is a multiple of 3».",
            ),
            L(
                "Si no es ninguno, devuelve String(i).",
                "Si no és cap, retorna String(i).",
                "If none applies, return String(i).",
            ),
        ],
    ),
]
