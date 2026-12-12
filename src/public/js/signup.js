console.log('Signup frontend javascript file');

$(function () {
    $('#member-image').on('change', function () {
        const file = this.files[0];
        if (!file) return;

        const validImageType = ['image/jpg', 'image/jpeg', 'image/png'];
        if (!validImageType.includes(file.type)) {
            alert('Please insert only jpeg, jpg and png!');
            this.value = '';
            return;
        }
        $('.upload-btn img').attr('src', URL.createObjectURL(file));
    });
});

function validateSignupForm() {
    const memberNick = $('#shop').val().trim(),
        memberPhone = $('#phone').val().trim(),
        memberPassword = $('#password').val(),
        confirmPassword = $('#repeat').val(),
        file = $('#member-image').get(0).files[0];

    if (!memberNick || !memberPhone || !memberPassword || !confirmPassword) {
        alert('Please insert all required inputs');
        return false;
    }
    if (!/^010\d{8}$/.test(memberPhone)) {
        alert('Phone number must be 11 digits, like 01012345678');
        return false;
    }
    if (memberPassword !== confirmPassword) {
        alert('Password differs, please check!');
        return false;
    }
    if (!file) {
        alert('Please insert shop image!');
        return false;
    }
    return true;
}