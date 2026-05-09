# 🚀 Cómo iniciar CanchaYa en 3 pasos

Guía pensada para **personas sin conocimientos técnicos**. No necesitas abrir
terminales ni escribir comandos.

---

## ✅ Lo único que tu computador debe tener

Solo necesitas instalar **dos programas gratuitos** una sola vez. Si ya los tienes,
salta al **Paso 3**.

### 1️⃣ Node.js (motor de la aplicación)

- Ve a **https://nodejs.org/es/download**
- Descarga la versión **LTS** (la recomendada, botón verde grande).
- Ejecuta el instalador y deja todas las opciones por defecto. Siguiente, siguiente, finalizar.

### 2️⃣ Docker Desktop (almacén de datos)

- Ve a **https://www.docker.com/products/docker-desktop/**
- Descarga la versión para tu sistema operativo (Windows o Mac).
- Instálalo y reinicia el computador si te lo pide.
- Después de instalarlo, **ábrelo desde el menú Inicio o el Launchpad**.
  Verás un icono de ballena 🐳 en la barra de tareas — eso significa que está activo.

> 💡 **¿Cómo sé si todo está bien instalado?**
> Antes de iniciar la aplicación, haz **doble clic en `Verificar Sistema`**
> (`.bat` en Windows, `.command` en Mac). Te dirá si te falta algo.

---

## 🎬 Paso 3: ¡Inicia la aplicación!

Solo haz **doble clic** en este archivo, dependiendo de tu sistema:

| Sistema | Archivo |
| --- | --- |
| 🪟 **Windows** | `Iniciar.bat` |
| 🍎 **macOS** | `Iniciar.command` |
| 🐧 **Linux** | `iniciar.sh` |

Se abrirá una ventana negra mostrando lo que está pasando:

```
[1/7] Verificando programas necesarios
[2/7] Configurando archivos de entorno
[3/7] Iniciando base de datos (Postgres en Docker)
[4/7] Verificando dependencias
[5/7] Preparando base de datos
[6/7] Encendiendo el servidor y la aplicación
[7/7] Esperando a que la aplicación esté lista
```

**La primera vez puede tardar 3-5 minutos** porque se descargan las dependencias.
Las siguientes veces tarda solo unos segundos.

Cuando termine, **se abrirá automáticamente tu navegador** en `http://localhost:5173`
con la aplicación lista para usar. 🎉

---

## 👤 Cuentas para entrar

| Tipo | Correo | Contraseña |
| --- | --- | --- |
| **Administrador** | admin@canchaya.co | Admin1234* |
| **Usuario normal** | juan@correo.co | Usuario1234* |

> Con la cuenta de administrador puedes gestionar canchas y ver reportes.
> Con la cuenta de usuario puedes reservar canchas como un cliente real.

---

## 🛑 Para detener la aplicación

Cuando termines de usarla, haz doble clic en:

| Sistema | Archivo |
| --- | --- |
| 🪟 **Windows** | `Detener.bat` |
| 🍎 **macOS** | `Detener.command` |
| 🐧 **Linux** | `detener.sh` |

O simplemente cierra la ventana negra que se abrió al iniciar.

---

## ❓ Preguntas frecuentes

**No se abre el navegador automáticamente.**
Abre tu navegador y entra manualmente a **http://localhost:5173**

**Aparece "Docker Desktop no está corriendo".**
Abre Docker Desktop desde el menú Inicio (Windows) o el Launchpad (Mac) y espera a
ver el icono de ballena 🐳 en la barra de tareas. Luego vuelve a hacer doble clic en
`Iniciar`.

**La primera vez tarda mucho.**
Es normal. La primera vez se descargan ~300 MB de dependencias. Las siguientes
veces toma solo 10-15 segundos.

**¿Mis datos se borran al cerrar?**
No. La base de datos guarda todo y al volver a iniciar verás las mismas reservas y
canchas. Si quieres empezar de cero, ejecuta `Detener` y luego desde Docker Desktop
elimina el volumen `canchaya_pgdata`.

**¿Puedo abrirlo en mi celular o tableta?**
Sí, mientras estés conectado a la misma red Wi-Fi. En el dispositivo, abre el
navegador y entra a `http://[IP-de-tu-computador]:5173`. Para saber tu IP, en
Windows: Inicio → cmd → escribe `ipconfig` → busca "Dirección IPv4".

**Algo no funciona.**
Haz doble clic en **`Verificar Sistema`** — te mostrará exactamente qué falta.

---

## 📚 ¿Quieres saber más?

- [README.md](README.md) — descripción técnica completa.
- [docs/TRAZABILIDAD.md](docs/TRAZABILIDAD.md) — mapeo de requisitos del SRS.
- [docs/PAGOS.md](docs/PAGOS.md) — cómo activar pasarelas reales (Wompi, Mercado Pago).
