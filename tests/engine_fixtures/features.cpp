#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <iomanip>
using namespace std;

void duplica(vector<int> &v) {
    for (int &x : v) x *= 2;
}

bool es_par(int n) {
    return n % 2 == 0;
}

int main() {
    vector<int> datos(3, 1);
    vector<string> nombres = {"Ona", "Pol"};
    std::string saludo = "hola";
    long long total = 0LL;
    datos.push_back(7);
    duplica(datos);
    sort(datos.begin(), datos.end());
    reverse(datos.begin(), datos.end());
    for (auto n : datos) {
        total += n;
    }
    cout << fixed << setprecision(2) << total / 3.0 << endl;
    std::cout << saludo.substr(0, 2) << " " << nombres[1] << endl;
    if (es_par(total) == true) cout << "par" << '\n';
    swap(datos[0], datos[1]);
    cout << (datos.size() > 2) << " " << max(datos[0], datos[1]) << endl;
    int k = ++total;
    cin >> k;
    return 0;
}
