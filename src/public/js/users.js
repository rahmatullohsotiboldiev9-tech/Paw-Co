
console.log("Users frontend javascript file");

$(function () {
    $(".member-status").on("change", function (e) {
        const id = e.target.id,
            memberStatus = $(`#${id}.member-status`).val();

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
function renderUsers() {
    const q = searchInput.value.toLowerCase();
    const min = parseFloat(minSpent.value) || 0;
    const max = parseFloat(maxSpent.value) || Infinity;
    const sort = sortSpent.value;


    if (sort === "asc") result.sort((a, b) => a.totalSpent - b.totalSpent);
    if (sort === "desc") result.sort((a, b) => b.totalSpent - a.totalSpent);

    drawTable(result); // your existing function that builds the table rows
}

[searchInput, sortSpent, minSpent, maxSpent].forEach(el =>
    el.addEventListener("input", renderUsers)
);