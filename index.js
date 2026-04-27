console.log("Servidor node funcionando");

const BASE_URL = "https://fakestoreapi.com";
const PRODUCTS_URL = BASE_URL + "/products";
const VALID_METHODS = ["GET", "POST", "DELETE"];
const VALID_COLLECTIONS = {
    products: ["GET", "POST", "DELETE"]
};

const [, , rawMethod, rawResource, ...args] = process.argv;
const method = rawMethod?.toUpperCase();
const resource = rawResource?.toLowerCase();

//console.log( { method, resource, args});

// ----- AUX -----
function cleanData(productsToDisplay) {
    const cleanData = productsToDisplay.map(item => ({
        ID: item.id,
        Product: item.title.length > 30 ? item.title.substring(0,30) + "..." : item.title,
        Price: `$${item.price}`,
        Category: item.category,
        Rating: item.rating ? `${item.rating.rate} ⭐` : "N/A"
    }))

    return cleanData;
}
async function showData(res) {
    if (!res.ok) {
        throw new Error(`Error HTTP: ${res.status}`);
    }

    const text = await res.text();
    if (!text || text === "null") {
        console.log("❌ No se encontró el producto");
        return;
    }

    let data;
    try {
        data= JSON.parse(text);
    } catch {
        console.log("❌ Respuesta inválida de la API");
        return;
    }
    //const data = await res.json(); <--- esto no funciona porque la API devuelve 200 cuando no encuentra el producto y puede estar vacio.
    // Si data es un array, lo limpiamos. Si es un objeto único, lo metemos en un array.
    const productsToDisplay = Array.isArray(data) ? data : [data];
    const formattedData = cleanData(productsToDisplay);
    console.table(formattedData);
}

function parseResource(resource) {
    const [ collection, id] = resource.split("/");
    return { collection, id };
}

// ----- API - HELPERS -----
async function getAllProducts() {
    const res = await fetch(`${PRODUCTS_URL}`);
    showData(res);
}

async function getProductId(id) {
    const res = await fetch(`${PRODUCTS_URL}/${id}`);
    showData(res);
}

async function createProduct(title, price, category) {
    const res = await fetch(`${PRODUCTS_URL}`, {
        method: "POST",
        headers: {
            "Content-type": "application/json"
        },
        body: JSON.stringify({
            title,
            price: Number(price),
            category
        })
    });

    showData(res);
}

async function deleteProduct(id) {
    const res = await fetch(`${PRODUCTS_URL}/${id}`, {
        method: "DELETE"
    });
    showData(res);
}
// ---------------------------------------
// VALIDATIONS
function validateMethod(method) {
    if (!VALID_METHODS.includes(method)) {
        throw new Error(`Método inválido: ${method}`);
    }
}

function validateCollection(collection) {
    if (!VALID_COLLECTIONS[collection]) {
        throw new Error(`Colección inválida: ${collection}`);
    }
}

function validateMethodForCollection(method, collection) {
    const allowed = VALID_COLLECTIONS[collection];

    if (!allowed.includes(method)) {
        throw new Error(`Método ${method} no está permitido para ${collection}`);
    }
}

function validatePostArgs(args) {
    const [title, price, category] = args;

    if (!title || !price || !category) {
        throw new Error(`Faltan datos: título, precio, categoría`);
    }

    if (isNaN(Number(price))) {
        throw new Error("El precio debe ser un número");
    }
}

function validateId(id) {
    if (!id || isNaN(Number(id))) {
        throw new Error("Id inválido");
    }
}

// ----- MAIN -----
async function main() {
    try {
        if (!rawMethod || !rawResource) {
            throw new Error("Faltan argumentos");
        }

        validateMethod(method);

        const { collection, id } = parseResource(resource);
        validateCollection(collection);
        validateMethodForCollection(method, collection);

        if (method === "GET") {
            if (id) {
                validateId(id);
                await getProductId(id);
            } else {
                await getAllProducts();
            }
        } else if (method === "POST") {
            validatePostArgs(args);
            await createProduct(...args);
        } else if (method === "DELETE") {
            validateId(id);
            await deleteProduct(id);
        }


    } catch (error) {
        console.error("❌", error.message);
    }   
}

main();