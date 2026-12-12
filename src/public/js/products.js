console.log("Products frontend javascript file");


const VOLUME_COLLECTION = "SUPPLIES";

$(function () {
    // Switch between the size and volume dropdowns
    $(".product-collection").on("change", function () {
        const selectedValue = $(this).val();
        if (selectedValue === VOLUME_COLLECTION) {
            $("#product-collection").hide();
            $("#product-volume").show();
        } else {
            $("#product-volume").hide();
            $("#product-collection").show();
        }
    });

    // New Product: only SHOW the form (the form starts hidden via inline style)
    $("#process-btn").on("click", function () {
        $(".dish-container").slideDown(500);
        $("#process-btn").css("display", "none");
    });

    // Cancel: hide the form and bring the button back
    $("#cancel-btn").on("click", function () {
        $(".dish-container").slideUp(200);
        $("#process-btn").css("display", "flex");
    });


    $(".new-product-status").on("focus", function () {

        $(this).data("previous", $(this).val());
    });

    $(".new-product-status").on("change", async function (e) {
        const id = e.target.id;
        const $select = $(this);
        const productStatus = $select.val();


        if (productStatus === "DELETE" && !confirm("Are you sure to delete this product?")) {
            $select.val($select.data("previous"));
            return;
        }

        try {
            const response = await axios.post(`/admin/product/${id}`, {
                productStatus: productStatus,
            });
            const result = response.data;

            if (result.data) {
                if (productStatus === "DELETE") {
                    // remove the row right away
                    $select.closest("tr").fadeOut(200, function () {
                        $(this).remove();
                    });
                } else {
                    $select.blur();
                }
            } else {
                alert("Product update failed!");
                $select.val($select.data("previous"));
            }
        } catch (err) {
            console.log(err);
            alert("Product update failed!");
            $select.val($select.data("previous"));
        }
    });

    // Price conversion
    // 1) Product list: fill every price cell
    $(".price-multi").each(function () {
        const usd = Number($(this).data("usd"));
        $(this).text(Number.isNaN(usd) ? "" : formatAllPrices(usd));
    });

    // 2) Create form: live preview while typing
    $(".product-price").on("input", function () {
        const usd = parseFloat($(this).val());
        $(".price-preview").text(
            Number.isNaN(usd) || usd < 0 ? "" : formatAllPrices(usd),
        );
    });
});

// Called from the form: onsubmit="return validateForm()"
function validateForm() {
    const productName = $(".product-name").val();
    const productPrice = $(".product-price").val();
    const productLeftCount = $(".product-left-count").val();
    const productCollection = $(".product-collection").val();
    const productDesc = $(".product-desc").val();
    const productStatus = $(".product-status").val();

    if (
        productName === "" ||
        productPrice === "" ||
        productLeftCount === "" ||
        productCollection === "" ||
        productDesc === "" ||
        productStatus === ""
    ) {
        alert("Please insert all details!");
        return false;
    }
    return true;
}

function previewFileHandler(input, order) {
    const file = input.files[0];
    if (!file) return; // user cancelled the file dialog

    const validImageType = ["image/jpg", "image/jpeg", "image/png"];
    if (!validImageType.includes(file.type)) {
        alert("Please insert only jpeg, jpg and png!");
        input.value = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = function () {
        $(`#image-section-${order}`).attr("src", reader.result);
    };
    reader.readAsDataURL(file);
}

// Rates are per 1 USD. PLACEHOLDERS: replace with current rates.
const RATES = { USD: 1, KRW: 13500, UZS: 12200 };

function formatCurrency(usd, currency) {
    const digits = currency === "USD" ? 2 : 0;
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    }).format(usd * RATES[currency]);
}

function formatAllPrices(usd) {
    return [
        formatCurrency(usd, "USD"),
        formatCurrency(usd, "KRW"),
        formatCurrency(usd, "UZS"),
    ].join(" · ");
}

(function () {
    const input = document.getElementById('product-search');
    const tbody = document.querySelector('.dishes-table tbody');
    const none = document.getElementById('product-no-match');
    const count = document.getElementById('product-count');
    if (!input || !tbody) return;

    const rows = Array.from(tbody.querySelectorAll('tr[data-id]'));

    // data-attributes to search (data-name -> 'name', etc.)
    const fields = ['name', 'collection', 'type', 'size', 'volume', 'price', 'nick', 'phone', 'status'];

    // true = also hide rows that don't match, false = keep them below the matches
    const HIDE_NON_MATCHES = false;

    // remember the original order so clearing the search restores it
    rows.forEach(function (tr, i) { tr.dataset.order = i; });

    input.addEventListener('input', function () {
        const q = input.value.trim().toLowerCase();
        let shown = 0;

        const scored = rows.map(function (tr) {
            let score = 0;
            if (q) {
                fields.forEach(function (f) {
                    const value = String(tr.dataset[f] || '').toLowerCase();
                    if (value.includes(q)) score += (f === 'name' ? 2 : 1);
                });
            }
            return { tr: tr, score: score, order: Number(tr.dataset.order) };
        });

        // best matches first, ties keep their original order
        scored.sort(function (a, b) {
            return b.score - a.score || a.order - b.order;
        });

        scored.forEach(function (item) {
            const isMatch = !q || item.score > 0;
            tbody.appendChild(item.tr);              // moves the row into its new position
            item.tr.classList.toggle('search-match', !!q && isMatch);
            item.tr.hidden = HIDE_NON_MATCHES && !isMatch;
            if (isMatch) shown++;
        });

        if (none) none.hidden = !q || shown !== 0;
        if (count) count.textContent = q ? shown + ' of ' + rows.length : '';
    });
})();