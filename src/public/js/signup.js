console.log('Signup frontend javascript file');

$(function () {
    const defaultHero = $('.signup-hero').attr('src'); // remember the Pet Shop image

    $('#member-image').on('change', function () {
        const file = this.files[0];

        // no file chosen: go back to the default image
        if (!file) {
            $('.signup-hero').attr('src', defaultHero).removeClass('Success');
            return;
        }

        const validImageType = ['image/jpg', 'image/jpeg', 'image/png'];
        if (!validImageType.includes(file.type)) {
            alert('Please insert only jpeg, jpg and png!');
            this.value = '';
            $('.signup-hero').attr('src', defaultHero).removeClass('Success');
            return;
        }

        // show the chosen image on the left panel
        $('.signup-hero')
            .attr('src', URL.createObjectURL(file))
            .addClass('Success');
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