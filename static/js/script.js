let products = [];
let currentProduct = null;

// Названия категорий
const categories = {
    very_needed: "ОЧЕНЬ НУЖНО",
    want: "ХОЧУ",
    dream: "МЕЧТА",
    like: "ПРОСТО НРАВИТСЯ"
};

// Форматирование цены
function formatPrice(price) {
    if (price === null || price === undefined || price === "") {
        return "";
    }

    if (typeof price === "number") {
        return `${price.toLocaleString("ru-RU")} ₽`;
    }

    const numeric = Number(String(price).replace(/\s+/g, "").replace(",", "."));
    if (!Number.isNaN(numeric) && String(price).trim() !== "") {
        return `${numeric.toLocaleString("ru-RU")} ₽`;
    }

    return String(price);
}

// Загружаем товары с сервера
async function loadProducts() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Ошибка загрузки товаров");
        }

        products = await response.json();

        renderProducts();
    } catch (error) {
        console.error(error);

        document.getElementById("products").innerHTML =
            "<p>Не удалось загрузить товары.</p>";
    }
}

// Создаём карточки товаров
function renderProducts() {
    const container = document.getElementById("products");

    container.innerHTML = "";

    products.forEach(product => {
        const card = document.createElement("div");
        card.className = "product-card";

        if (product.reserved) {
            card.classList.add("is-reserved");
        }

        card.onclick = function () {
            openProduct(product.id);
        };

        // Плашка категории
        if (categories[product.category]) {
            const badge = document.createElement("div");
            badge.className = "product-category";
            badge.textContent = categories[product.category];

            if (
                product.category === "dream" ||
                product.category === "very_needed"
            ) {
                badge.classList.add("burgundy");
            }

            card.appendChild(badge);
        }

        // Картинка товара
        const image = document.createElement("img");
        image.className = "product-image";
        image.src = product.image_url;
        image.alt = product.title;

        image.onerror = function () {
            this.style.display = "none";
        };

        card.appendChild(image);

        // Цена на карточке
        const formattedPrice = formatPrice(product.price);
        if (formattedPrice) {
            const meta = document.createElement("div");
            meta.className = "product-meta";

            const price = document.createElement("div");
            price.className = "product-price";
            price.textContent = formattedPrice;

            meta.appendChild(price);
            card.appendChild(meta);
        }

        // Кнопка бронирования
        const button = document.createElement("button");
        button.textContent = product.reserved
            ? "ЗАБРОНИРОВАНО"
            : "ЗАБРОНИРОВАТЬ";

        if (product.reserved) {
            button.classList.add("is-reserved");
        }

        button.onclick = function (event) {
            event.stopPropagation();
            openProduct(product.id);
        };

        card.appendChild(button);
        container.appendChild(card);
    });
}

// Открываем товар
function openProduct(id) {
    currentProduct = id;

    const product = products.find(item => item.id === id);

    if (!product) {
        return;
    }

    // Картинка
    const modalPlaceholder = document.getElementById("modalPlaceholder");
    modalPlaceholder.innerHTML = "";

    if (product.image_url) {
        const image = document.createElement("img");
        image.src = product.image_url;
        image.alt = product.title;
        image.className = "modal-image";

        modalPlaceholder.appendChild(image);
    }

    // Информация о товаре
    document.getElementById("modalTitle").textContent = product.title;
    document.getElementById("modalPrice").textContent = formatPrice(product.price);
    document.getElementById("modalDescription").textContent = product.description;
    document.getElementById("shopLink").href = product.shop_url || "#";

    // Кнопка бронирования
    const reserveButton = document.querySelector(".reserve-button");

    if (product.reserved) {
        reserveButton.textContent = "ОТМЕНИТЬ БРОНЬ";
        reserveButton.classList.add("is-reserved");
        reserveButton.disabled = false;
        reserveButton.onclick = cancelProduct;
    } else {
        reserveButton.textContent = "ЗАБРОНИРОВАТЬ";
        reserveButton.classList.remove("is-reserved");
        reserveButton.disabled = false;
        reserveButton.onclick = reserveProduct;
    }

    document.getElementById("productModal").classList.add("active");
}

// Бронируем товар
async function reserveProduct() {
    if (!currentProduct) {
        return;
    }

    const button = document.querySelector(".reserve-button");
    button.disabled = true;
    button.textContent = "БРОНИРОВАНИЕ...";

    try {
        const response = await fetch(
            `/api/products/${currentProduct}/reserve`,
            {
                method: "POST"
            }
        );

        const data = await response.json();

        if (response.ok && data.success) {
            const product = products.find(item => item.id === currentProduct);

            if (product) {
                product.reserved = true;
            }

            button.textContent = "ОТМЕНИТЬ БРОНЬ";
            button.classList.add("is-reserved");
            button.disabled = false;
            button.onclick = cancelProduct;

            renderProducts();
        } else {
            alert("Этот товар уже забронировал другой пользователь.");
            await loadProducts();
        }
    } catch (error) {
        console.error(error);

        button.disabled = false;
        button.textContent = "ЗАБРОНИРОВАТЬ";
        button.classList.remove("is-reserved");
        button.onclick = reserveProduct;

        alert("Не удалось забронировать товар.");
    }
}

// Отменяем бронь
async function cancelProduct() {
    if (!currentProduct) {
        return;
    }

    const button = document.querySelector(".reserve-button");
    button.disabled = true;
    button.textContent = "ОТМЕНА...";

    try {
        const response = await fetch(
            `/api/products/${currentProduct}/cancel`,
            {
                method: "POST"
            }
        );

        const data = await response.json();

        if (response.ok && data.success) {
            const product = products.find(item => item.id === currentProduct);

            if (product) {
                product.reserved = false;
            }

            button.textContent = "ЗАБРОНИРОВАТЬ";
            button.classList.remove("is-reserved");
            button.disabled = false;
            button.onclick = reserveProduct;

            renderProducts();
        } else if (response.status === 403) {
            alert("Вы не можете отменить чужую бронь.");

            button.textContent = "ОТМЕНИТЬ БРОНЬ";
            button.classList.add("is-reserved");
            button.disabled = false;
            button.onclick = cancelProduct;
        } else {
            alert("Товар уже свободен.");
            await loadProducts();
        }
    } catch (error) {
        console.error(error);

        button.disabled = false;
        button.textContent = "ОТМЕНИТЬ БРОНЬ";
        button.classList.add("is-reserved");
        button.onclick = cancelProduct;
    }
}

// Закрываем окно
function closeProduct() {
    document.getElementById("productModal").classList.remove("active");
}

// Закрытие окна при клике вне окна
window.onclick = function (event) {
    const modal = document.getElementById("productModal");

    if (event.target === modal) {
        closeProduct();
    }
};

// Загружаем товары
loadProducts();
