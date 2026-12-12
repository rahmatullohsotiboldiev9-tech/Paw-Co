console.log("Users frontend javascript file");

/** Member status update */
$(function () {
    $(".member-status").on("change", function (e) {
        const id = e.target.id,
            memberStatus = $(`#${id}.member-status`).val();

        // keep the pill colour and the row's search data in sync
        e.target.dataset.status = memberStatus;
        $(e.target).closest("tr").attr("data-status", memberStatus);

        axios
            .post("/admin/user/edit", {
                _id: id,
                memberStatus: memberStatus,
            })
            .then((response) => {
                console.log("response:", response);
                const result = response.data;

                if (result.data) {
                    $(".member-status").blur();
                } else alert("User update failed!");
            })
            .catch((err) => {
                console.log(err);
                alert("User update failed!");
            });
    });
});

/** Search + sort by total spent */
(function () {
    const tbody = document.querySelector(".member-rows");
    const searchEl = document.getElementById("searchInput");
    const sortEl = document.getElementById("sortSpent");
    const noMatch = document.getElementById("user-no-match");
    const count = document.getElementById("user-count");

    if (!tbody || !searchEl) return;

    const rows = Array.from(tbody.querySelectorAll("tr.member-row"));

    // how well a row matches the typed text (higher = closer to the top)
    function scoreRow(tr, q) {
        const nick = String(tr.dataset.nick || "").toLowerCase();
        const phone = String(tr.dataset.phone || "").toLowerCase();
        let score = 0;

        if (nick.startsWith(q)) score += 6;                                        // name starts with it
        else if (nick.split(/\s+/).some(function (w) { return w.startsWith(q); })) score += 4; // a word starts with it
        else if (nick.includes(q)) score += 2;                                     // only appears inside the name

        if (phone.startsWith(q)) score += 3;
        else if (phone.includes(q)) score += 1;

        return score;
    }

    // true = hide rows that don't match; false = keep them below the matches
    // (while a sort is selected, non-matching rows are always hidden)
    const HIDE_NON_MATCHES = true;

    rows.forEach(function (tr, i) {
        tr.dataset.order = i;
    });

    function apply() {
        const q = searchEl.value.trim().toLowerCase();
        const sort = sortEl ? sortEl.value : "";
        const hideOthers = HIDE_NON_MATCHES || sort !== "";

        const items = rows.map(function (tr) {
            return {
                tr: tr,
                score: q ? scoreRow(tr, q) : 0,
                spent: parseFloat(tr.dataset.spent) || 0,
                order: Number(tr.dataset.order),
            };
        });

        items.sort(function (a, b) {
            if (sort === "asc") return a.spent - b.spent;
            if (sort === "desc") return b.spent - a.spent;
            return b.score - a.score || a.order - b.order; // best matches first
        });

        let shown = 0;
        items.forEach(function (item) {
            const isMatch = !q || item.score > 0;
            const visible = isMatch || !hideOthers;

            tbody.appendChild(item.tr);
            item.tr.style.display = visible ? "" : "none";
            item.tr.classList.toggle("search-match", !!q && isMatch);

            if (visible) {
                shown++;
                const idx = item.tr.querySelector(".member-index");
                if (idx) idx.textContent = shown;
            }
        });

        // keep the "no match" row last
        if (noMatch) {
            tbody.appendChild(noMatch);
            noMatch.hidden = shown !== 0 || rows.length === 0;
        }
        if (count) count.textContent = q ? shown + " of " + rows.length : "";
    }

    [searchEl, sortEl].forEach(function (el) {
        if (!el) return;
        el.addEventListener("input", apply);
        el.addEventListener("change", apply);
    });
})();