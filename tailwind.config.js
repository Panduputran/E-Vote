import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Plus Jakarta Sans', ...defaultTheme.fontFamily.sans],
            },
            colors: {
                brand: {
                    navy: '#17337A',
                    'navy-hover': '#112760',
                    blue: '#2563EB',
                    'blue-soft': '#EFF6FF',
                    crimson: '#C8232C',
                },
            },
            boxShadow: {
                xs: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
            },
        },
    },

    plugins: [forms],
};
