# Deploy de Zynkora Aeropuertos a GCP (sitio estático + HTTPS)

Objetivo: el proyecto (tótem + central + shared) corriendo en **una VM** de GCP,
servido por **HTTPS** en un dominio público, para mostrarlo/compartirlo sin tener
que levantar nada en local.

> **Origen:** este recipe es la versión reutilizable del deploy real de
> `zynkora-galicia` (mismo patrón GCP + nginx + Let's Encrypt + sslip.io).
> Galicia además tiene backend/postgres/Auth0/MQTT; **este proyecto es estático**,
> así que acá va solo lo necesario: **nginx (TLS) + certbot**. Si más adelante
> sumás API/broker, mirá `infra/` de galicia para copiar esos servicios.

## Arquitectura de deploy

```
Internet ── HTTPS 443 ──▶ Nginx (VM e2-micro, Docker)
                          └── estáticos: /  /totem  /central  /shared
```

- **Región / VM:** `us-central1`, **e2-micro** (elegible free-tier).
- **Dominio:** `sslip.io` sobre la IP externa (sin comprar dominio). Ej.: IP
  `34.55.66.77` → `34-55-66-77.sslip.io`.
- **TLS:** Let's Encrypt (Certbot). Nginx termina TLS.
- **Puertos abiertos:** solo **80** y **443**.

> ⚠️ **Costos:** la VM es lo único que factura (e2-micro es free-tier en us).
> No crear recursos sin OK. Requiere una **cuenta de billing abierta**.

---

## 0) Prerrequisitos (una vez)

```bash
gcloud auth list                     # tu cuenta activa
gcloud billing accounts list         # una con OPEN=True
```

Variables (ajustá el sufijo para que sea único):

```bash
export PROJECT_ID="zynkora-aeropuertos-$(date +%s)"
export BILLING_ACCOUNT="XXXXXX-XXXXXX-XXXXXX"   # sacala de `gcloud billing accounts list` (una con OPEN=True)
export ZONE="us-central1-a"
export REGION="us-central1"
export VM="zynkora-aeropuertos"
```

## 1) Proyecto + billing + APIs

```bash
gcloud projects create "$PROJECT_ID" --name="Zynkora Aeropuertos"
gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT"
gcloud config set project "$PROJECT_ID"
gcloud services enable compute.googleapis.com
```

## 2) Firewall (80 + 443)

```bash
gcloud compute firewall-rules create zynkora-web \
  --allow=tcp:80,tcp:443 --direction=INGRESS \
  --target-tags=zynkora --description="HTTP/HTTPS Zynkora"
```

## 3) Crear la VM (e2-micro, Ubuntu, IP externa)

```bash
gcloud compute instances create "$VM" \
  --zone="$ZONE" --machine-type=e2-micro \
  --image-family=ubuntu-2204-lts --image-project=ubuntu-os-cloud \
  --boot-disk-size=15GB --tags=zynkora

export IP=$(gcloud compute instances describe "$VM" --zone="$ZONE" \
  --format='get(networkInterfaces[0].accessConfigs[0].natIP)')
export DOMAIN=$(echo "$IP" | tr '.' '-').sslip.io
echo "IP=$IP  DOMAIN=$DOMAIN"
```

## 4) Instalar Docker en la VM

```bash
gcloud compute ssh "$VM" --zone="$ZONE" --command='
  sudo apt-get update -qq &&
  sudo apt-get install -y -qq docker.io docker-compose-plugin rsync &&
  sudo usermod -aG docker $USER'
```

## 5) Copiar el repo a la VM

Desde la raíz del proyecto, en tu máquina:

```bash
gcloud compute scp --zone="$ZONE" --recurse \
  ./ "$VM":~/zynkora \
  --scp-flag="-o" --scp-flag="StrictHostKeyChecking=no"
```

> El web root de nginx será `~/zynkora` (el proyecto entero), así que `/totem`,
> `/central` y `/shared` resuelven igual que en local.

## 6) Configurar el dominio

En la VM (`gcloud compute ssh "$VM" --zone="$ZONE"`), dentro de `~/zynkora`:

```bash
cd ~/zynkora
cp infra/.env.example infra/.env
# Editá infra/.env y completá DOMAIN=$DOMAIN y EMAIL=<tu-mail>
nano infra/.env
```

## 7) Obtener el certificado (una vez)

Con el puerto 80 libre, en la VM:

```bash
cd ~/zynkora
source infra/.env
docker run --rm -p 80:80 \
  -v zynkora_certbot-conf:/etc/letsencrypt \
  -v zynkora_certbot-www:/var/www/certbot \
  certbot/certbot certonly --standalone \
  -d "$DOMAIN" --agree-tos -m "$EMAIL" --no-eff-email --non-interactive
```

> Los volúmenes `zynkora_certbot-*` son los mismos que usa el compose (el prefijo
> `zynkora_` viene del `-p zynkora` de abajo).

## 8) Levantar el stack

```bash
cd ~/zynkora
docker compose -p zynkora --project-directory . \
  -f infra/docker-compose.prod.yml --env-file infra/.env up -d
docker compose -p zynkora --project-directory . \
  -f infra/docker-compose.prod.yml --env-file infra/.env ps
```

> **Importante:** correr SIEMPRE desde la raíz con `-p zynkora --project-directory .`.
> Eso fija el nombre de proyecto (prefijo de volúmenes `zynkora_`, donde vive el
> certificado) y hace que las rutas relativas del compose resuelvan desde la raíz.

Servicios que levanta: **nginx + certbot** (2).

## 9) Verificar

```bash
curl -I  https://$DOMAIN/                  # 200/301
curl -Is https://$DOMAIN/totem/index.html  # 200
curl -Is https://$DOMAIN/central/index.html
```

URLs finales:

- **Landing:** `https://<DOMAIN>/`
- **Tótem:** `https://<DOMAIN>/totem/index.html`
- **Central:** `https://<DOMAIN>/central/index.html`

---

## Actualizar UN archivo suelto (sin re-desplegar todo)

El patrón rápido para pushear un cambio (ej. una landing, un HTML):

```bash
# 1) subir el archivo a la VM
gcloud compute scp <archivo-local> "$VM":~/nombre.html \
  --zone="$ZONE" --project "$PROJECT_ID"

# 2) moverlo al web root (por ssh)
gcloud compute ssh "$VM" --zone="$ZONE" --command='
  sudo cp ~/nombre.html /home/<USUARIO_VM>/zynkora/ruta/ &&
  sudo chown <USUARIO_VM>:<USUARIO_VM> /home/<USUARIO_VM>/zynkora/ruta/nombre.html'
```

nginx sirve el web root montado read-only, así que el cambio se ve al instante.

---

## ⚠️ Gotcha de caché (heredado de galicia)

La regla de `no-cache` de nginx cubre `html/js/css`. Si el proyecto **compila JSX
en el browser** (`<script type="text/babel" src="algo.jsx">`), OJO: por defecto
los `.jsx` **no** entran en esa regla y el navegador los cachea → ves versiones
viejas tras un deploy. En el `zynkora.conf.template` de acá **ya se incluyó `jsx`**
en la regex de no-cache. Si aun así ves algo viejo, forzá con `?v=N` en el `<script>`.

---

## Notas de operación

- **IP estática:** conviene reservarla para que el `DOMAIN` (y el cert) sobrevivan
  a stop/start: `gcloud compute addresses create zynkora-ip --addresses="$IP" --region="$REGION"`.
- **Renovación TLS:** el servicio `certbot` corre `certbot renew` cada 12 h.
- **Apagar para no gastar:** `gcloud compute instances stop "$VM" --zone="$ZONE"`.
- **Credenciales:** nada de secretos en el repo. `infra/.env` va en `.gitignore`.
