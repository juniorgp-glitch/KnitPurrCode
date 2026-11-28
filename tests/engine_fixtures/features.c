#include <stdio.h>
#include <string.h>
#define MAX 20
#define PI 3.14159

/* Comentario de bloque */
int suma(int a, int b);

int suma(int a, int b) {
    return a + b;
}

void saluda(char nombre[]) {
    printf("Hola, %s!\n", nombre);
}

int main(void) {
    const int LIMITE = 10;
    int x = 5, y = -3;
    unsigned long grande = 100UL;
    char letra = 'a', salto = '\n';
    char nombre[MAX] = "Mishi";
    int v[] = {3, 1, 2};
    float media = 0.5f;
    scanf("%d %d", &x, &y);
    // condicionales encadenados
    if (x > y && !(y == 0) || x % 2 == 0) {
        printf("%d\n", suma(x, y) * (x - y) / 2);
    } else if (x == y) {
        printf("iguales\n");
    } else {
        x = x > 0 ? x : -x;
    }
    for (int i = 0; i < LIMITE; i += 2) {
        if (i == 4) continue;
        v[i % 3] = v[(i + 1) % 3] - i;
    }
    while (x-- > 0) y++;
    do {
        y--;
    } while (y > 0);
    media = (float)(x + y) / 2 + PI;
    saluda(nombre);
    printf("%c%c", letra, salto);
    printf("%lu %.2f %d\n", grande, media, (int)strlen(nombre));
    return 0;
}
