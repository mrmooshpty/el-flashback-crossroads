# El Flashback · Panama Crossroads 2027

Prototipo independiente de una bitácora de festival. Permite elegir sets, añadir recuerdos, reproducir un resumen vertical de 45 segundos y descargar una entrada digital.

## Crear tu copia en ChatGPT Sites

1. Con acceso al repositorio, descarga el ZIP desde **Code → Download ZIP**.
2. Abre una conversación con acceso a Sites y adjunta el ZIP.
3. Copia el contenido de [PROMPT.md](PROMPT.md) en el mensaje y envíalo.
4. Abre la URL de tu nueva copia privada y pulsa **Demo · 45 s**. Después prueba **Crear mi Flashback**.

El prompt solo sirve si tu cuenta tiene acceso a Sites y puede leer los archivos. Si el conector de GitHub tiene acceso completo al repositorio puedes probar sin adjuntar el ZIP. La instalación en otra cuenta aún requiere validación.

## Prueba local

Desde la carpeta de index.html ejecuta `python3 -m http.server 8080 --bind 127.0.0.1` y abre http://127.0.0.1:8080/. No se necesita compilación. El archivo SHA256SUMS enumera los archivos de la app. Para comprobarlos en macOS usa `shasum -a 256 -c SHA256SUMS`.

## Datos y límites

El álbum se guarda en el navegador de ese dispositivo. Limpiar los datos del sitio puede borrarlo. Conserva tus originales. Las copias nuevas empiezan con la demo, sin recuerdos personales. Los horarios y las fotos de ejemplo son ilustrativos. La exportación requiere mantener activa la pantalla y depende de los formatos de grabación admitidos por el navegador.

## Créditos y uso

Prototipo privado. Antes de redistribuir públicamente, revisa los derechos del arte, marcas, fotografías y dependencias.

- [Panama Crossroads](https://panamacrossroads.net/) para el cartel, textura, personajes y elementos gráficos de la edición 2027.
- Fotos ilustrativas de Unsplash [festival](https://images.unsplash.com/photo-1501386761578-eac5c94b800a), [DJ](https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3), [luces](https://images.unsplash.com/photo-1506157786151-b8491531f063) y [público](https://images.unsplash.com/photo-1459749411175-04bf5292ceea).
- Anton de Google Fonts, licencia incluida en OFL.txt. exifr y heic-to incluyen sus textos de licencia.
- Música instrumental original de la demo, Amador.
