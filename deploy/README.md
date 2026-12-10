# Publicar MultiTools Online en un VPS de Hostinger

> **Configuración actual (diciembre de 2026):** la web está en el **hosting compartido** de Hostinger y se publica sola
> en cada push al repositorio conectado. El VPS sirve **solo la API** en `https://api.multitoools.com`
> (`deploy/use-api-subdomain.sh` con `REMOVE_WEB=1`). Para actualizar la API: `bash /var/www/multitools/deploy/update.sh`.

Guía paso a paso, desde contratar el VPS hasta tener `https://multitoools.com` funcionando.
Casi todo lo hace el script `install.sh`; tú solo copias y pegas comandos.

---

## 1. Contratar y preparar el VPS (en hPanel)
1. Contrata el **VPS KVM 2** (2 CPU, 8 GB de RAM): suficiente para la traducción, LibreOffice y el OCR.
2. Al configurarlo, elige el sistema operativo **Ubuntu 24.04** «plain» (**sin panel**: ni CloudPanel ni otros).
   El script instala y configura todo lo necesario; con un panel se pelearían por la configuración de nginx.
3. Pon una **contraseña de root larga** y guárdala en un gestor de contraseñas.
4. Apunta la **IP del VPS** (aparece en hPanel → VPS → Resumen).

## 2. Apuntar el dominio al VPS (DNS)
En hPanel → Dominios → `multitoools.com` → **DNS / Nameservers**:

| Tipo | Nombre | Apunta a | TTL |
|---|---|---|---|
| A | `@` | IP del VPS | 3600 |
| A | `www` | IP del VPS | 3600 |

Borra otros registros **A** o **AAAA** de `@` y `www` que apunten a otro sitio (por ejemplo, al hosting compartido).
El cambio puede tardar de minutos a unas horas. Puedes comprobarlo en PowerShell, en tu PC:
```powershell
Resolve-DnsName multitoools.com
```
Debe mostrar la IP de tu VPS. **Espera a que la muestre antes del paso 4**: si no, no se podrá activar HTTPS
(no pasa nada grave: el script te dirá cómo activarlo después).

## 3. Preparar Google
En [Google Cloud Console → Credenciales](https://console.cloud.google.com/apis/credentials) → tu cliente OAuth:
- En «Orígenes de JavaScript autorizados» añade `https://multitoools.com`.
- Si aún no lo hiciste, **restablece el secreto del cliente** (quedó expuesto en un chat). La web no lo usa.

## 4. Instalar todo
Abre la terminal del VPS: hPanel → VPS → botón **Terminal** (o desde tu PC: `ssh root@IP_DEL_VPS`).
Pega estos comandos **de uno en uno**:
```bash
apt-get update && apt-get install -y git
git clone https://github.com/Wisonyy/multitools.git /var/www/multitools
bash /var/www/multitools/deploy/install.sh
```
El script te pregunta:
- **ID de cliente de Google**: `857970146670-t9sqoq6qapjh3rtamkg7iniivauuc510.apps.googleusercontent.com`
- **Correo** para avisos del certificado HTTPS (el tuyo).
- Si descargar ya los **modelos de traducción** (~1,1 GB): responde `S`.

Tarda entre 10 y 25 minutos. Instala nginx, MariaDB, Python, Node.js 22, LibreOffice, el certificado HTTPS,
el cortafuegos, la API como servicio que se reinicia sola y el borrado automático de archivos caducados.
Crea la base de datos con una contraseña aleatoria y el archivo `backend/.env` con una **clave de cifrado nueva**.

> Si más adelante pones el repositorio en **privado**, `git clone` te pedirá usuario y un *token* de GitHub
> (Settings → Developer settings → Personal access tokens), no tu contraseña.

## 5. Guardar la clave de cifrado (¡importante!)
```bash
grep FILES_KEY /var/www/multitools/backend/.env
```
Copia ese valor a tu gestor de contraseñas. Sin él no se pueden leer los archivos guardados por los usuarios.
No lo pegues en chats ni lo subas a GitHub.

## 6. Comprobar
- Abre `https://multitoools.com`: debe verse la web con el candado.
- Prueba una herramienta del servidor, por ejemplo **Comprimir PDF**, y una del navegador, como **Unir PDF**.
- En `/cuenta`, inicia sesión con Google y guarda un archivo.
- Comprueba que `https://www.multitoools.com` te lleva a `https://multitoools.com`.

## 7. Que Google encuentre la web
1. Entra en [Google Search Console](https://search.google.com/search-console) y añade la propiedad de
   **dominio** `multitoools.com`. Te dará un registro **TXT**: añádelo en el DNS de hPanel.
2. En «Sitemaps», envía `https://multitoools.com/sitemap.xml`.
3. Las páginas suelen empezar a salir en Google en unos días o semanas.

---

## Publicar cambios nuevos
Cuando subas cambios a GitHub (`git push`), en la terminal del VPS:
```bash
bash /var/www/multitools/deploy/update.sh
```
Descarga los cambios, recompila la web y reinicia la API. No toca la base de datos ni `backend/.env`.

## Ver la base de datos con phpMyAdmin (opcional)
Por seguridad, phpMyAdmin **no** queda abierto en internet. Instálalo una vez:
```bash
bash /var/www/multitools/deploy/install-phpmyadmin.sh
```
Para usarlo, abre un túnel desde **PowerShell en tu PC** (déjalo abierto mientras lo uses):
```powershell
ssh -L 8081:127.0.0.1:8081 root@IP_DEL_VPS
```
y en tu navegador entra en `http://localhost:8081`. Usuario `multitools`; la contraseña es la que aparece
entre `multitools:` y `@` en la línea `DATABASE_URL` de `backend/.env`.

## Comandos útiles
| Para… | Comando |
|---|---|
| Ver si la API funciona | `systemctl status multitools-api` |
| Ver los mensajes de la API en directo | `journalctl -u multitools-api -f` |
| Reiniciar la API | `systemctl restart multitools-api` |
| Revisar la configuración de nginx | `nginx -t` |
| Activar HTTPS si falló en la instalación | `certbot --nginx --redirect -d multitoools.com -d www.multitoools.com` |
| Espacio en disco | `df -h` |

## Copias de seguridad
Lo único que no se puede recuperar desde GitHub es la base de datos y `backend/.env`
(los archivos guardados se borran a los 5 días de todos modos). Activa las **copias de seguridad
semanales del VPS** en hPanel y guarda `FILES_KEY` aparte.

## Archivos de esta carpeta
| Archivo | Qué hace |
|---|---|
| `install.sh` | Instalación completa en un VPS nuevo (una vez) |
| `update.sh` | Publica los cambios nuevos de GitHub |
| `nginx.conf` | Configuración del sitio (web, `/api`, caché, 404, `www` → sin `www`) |
| `multitools-api.service` | La API como servicio de systemd, con permisos mínimos |
| `install-phpmyadmin.sh` | phpMyAdmin privado, solo por túnel SSH (opcional) |
