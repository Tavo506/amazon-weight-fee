# Amazon weight & shipping fee

A browser extension that reads the weight from the Amazon product page you have open and calculates the shipping fee in Costa Rican colones. English and Spanish.

[Español](#español)

## Supported browsers

| Browser | Status |
|---|---|
| Brave, Chrome, Edge, Opera (Windows, macOS, Linux) | Uses standard Chromium extension features |
| Safari (macOS) | Temporary install only, not tested |
| Firefox | Not supported yet |
| Phones | Not supported |

## Install in Brave, Chrome, Edge or Opera

1. Download or clone this project and keep the folder somewhere permanent.
2. Open the extensions page: `brave://extensions`, `chrome://extensions`, `edge://extensions` or `opera://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the `extension` folder.
5. For private windows, open the extension's **Details** and turn on **Allow in Private** (Brave), **Allow in Incognito** (Chrome) or **Allow in InPrivate** (Edge).

After updating the files, click the reload button on the extension's card.

## Install in Safari (macOS)

These steps have not been tested, and menu names can differ between Safari versions.

1. Download or clone this project.
2. In Safari, open **Settings > Advanced** and turn on **Show features for web developers**.
3. Open the **Developer** tab, click **Add Temporary Extension…** and choose the `extension` folder. Allow unsigned extensions if Safari asks.
4. Make sure the extension is enabled in the **Extensions** tab.

Safari removes temporary extensions after a while, so you will have to add it again. A permanent install needs the extension packaged as a Safari app, which requires a paid Apple Developer membership to distribute.

## Use

Open a product page and click the extension icon. Check the weight it found, set the quantity and add it to your list. The list page has the total, the history and the settings.

If no weight is found, select the weight text on the page and click the icon again, or type it.

## Update without losing your history

Keep the extension folder where it is, update its files (for example with `git pull`) and click the reload button on the extension's card. Don't remove the extension: that deletes your list, history and settings.

## Backup

On the list page, **Export backup** saves your list, history and settings to a file. **Import backup** restores them: it adds the orders you are missing, replaces the price, minimum and language, and restores the current list only if yours is empty. It also works for moving your data to another browser or computer. Not tested in Safari.

## How the fee is calculated

- Total weight of the order in kg × ₡7,280.
- The minimum of 0.095 kg applies once to the whole order, not to each item.
- Shipping or package weight is preferred over item weight.
- The price and the minimum can be changed in the settings.

## Privacy and limits

The extension reads a page only when you click its icon, and sends nothing anywhere. Your list stays in the browser you use and is not synced with other browsers or computers.

Amazon's Conditions of Use restrict data extraction tools, so use it at your own discretion. Amazon can change its pages at any time, which may stop the reading from working. Always compare the weight shown with the page.

## Español

Extensión de navegador que lee el peso de la página de producto de Amazon que tiene abierta y calcula el costo de envío en colones.

### Navegadores

- **Brave, Chrome, Edge y Opera** (Windows, macOS, Linux): usa funciones estándar de extensiones de Chromium.
- **Safari** (macOS): solo instalación temporal, sin probar.
- **Firefox y teléfonos:** todavía no.

### Instalación en Brave, Chrome, Edge u Opera

1. Descargue o clone este proyecto y deje la carpeta en un lugar fijo.
2. Abra la página de extensiones: `brave://extensions`, `chrome://extensions`, `edge://extensions` u `opera://extensions`.
3. Active el **Modo de desarrollador** (Developer mode).
4. Haga clic en **Cargar descomprimida** (Load unpacked) y elija la carpeta `extension`.
5. Para ventanas privadas, abra **Detalles** de la extensión y active la opción para modo privado o incógnito (Allow in Private / Incognito / InPrivate).

### Instalación en Safari (macOS)

Estos pasos no se han probado y los nombres de los menús pueden variar según la versión.

1. Descargue o clone este proyecto.
2. En Safari, abra **Ajustes > Avanzado** y active las funciones para desarrolladores web.
3. En la pestaña **Desarrollador**, elija **Agregar extensión temporal** (Add Temporary Extension…) y seleccione la carpeta `extension`. Permita extensiones sin firmar si Safari lo pide.
4. Verifique que la extensión esté activada en la pestaña **Extensiones**.

Safari elimina las extensiones temporales después de un tiempo, así que habrá que agregarla de nuevo.

### Uso

Abra un producto y haga clic en el ícono de la extensión. Revise el peso, ponga la cantidad y agréguelo a la lista. Si no encuentra el peso, seleccione el texto del peso en la página y haga clic de nuevo, o escríbalo.

El mínimo de 0,095 kg se aplica una sola vez al pedido completo.

### Actualizar y respaldar

Para actualizar sin perder el historial, deje la carpeta en el mismo lugar, actualice los archivos y haga clic en el botón de recargar de la extensión. No la quite: eso borra su lista, historial y ajustes.

En la página de la lista, **Exportar respaldo** guarda sus datos en un archivo e **Importar respaldo** los restaura. También sirve para pasarlos a otro navegador o computadora.

## Development

No build step and no dependencies. Run the tests with `npm test` (Node 20 or newer).

`tests/fixtures/product.html` is an invented page used to check the page reader.

`artifact/index.html` is the web calculator. It imports `weight.js` and `fee.js` from `extension/lib`, published next to it.
