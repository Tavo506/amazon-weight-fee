# Amazon weight & shipping fee

A Brave extension that reads the weight from the Amazon product page you have open and calculates the shipping fee in Costa Rican colones. English and Spanish.

[Español](#español)

## Install

1. Download or clone this project and keep the folder somewhere permanent.
2. Open `brave://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. For private windows, open the extension's **Details** and turn on **Allow in Private**.

After updating the files, click the reload button on the extension's card.

## Use

Open a product page and click the extension icon. Check the weight it found, set the quantity and add it to your list. The list page has the total, the history and the settings.

If no weight is found, select the weight text on the page and click the icon again, or type it.

## How the fee is calculated

- Total weight of the order in kg × ₡7,280.
- The minimum of 0.095 kg applies once to the whole order, not to each item.
- Shipping or package weight is preferred over item weight.
- The price and the minimum can be changed in the settings.

## Privacy and limits

The extension reads a page only when you click its icon, and sends nothing anywhere. Your list stays in your browser, and private windows share it with normal ones.

Amazon's Conditions of Use restrict data extraction tools, so use it at your own discretion. Amazon can change its pages at any time, which may stop the reading from working. Always compare the weight shown with the page.

## Español

Extensión para Brave que lee el peso de la página de producto de Amazon que tiene abierta y calcula el costo de envío en colones.

### Instalación

1. Descargue o clone este proyecto y deje la carpeta en un lugar fijo.
2. Abra `brave://extensions` y active el **Modo de desarrollador** (Developer mode).
3. Haga clic en **Cargar descomprimida** (Load unpacked) y elija la carpeta `extension`.
4. Para ventanas privadas, abra **Detalles** de la extensión y active **Permitir en privado** (Allow in Private).

### Uso

Abra un producto y haga clic en el ícono de la extensión. Revise el peso, ponga la cantidad y agréguelo a la lista. Si no encuentra el peso, seleccione el texto del peso en la página y haga clic de nuevo, o escríbalo.

El mínimo de 0,095 kg se aplica una sola vez al pedido completo.

## Development

No build step and no dependencies. Run the tests with `npm test` (Node 20 or newer).

`tests/fixtures/product.html` is an invented page used to check the page reader.

`artifact/index.html` is the web calculator. It imports `weight.js` and `fee.js` from `extension/lib`, published next to it.
