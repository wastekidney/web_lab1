export default class Validate
{
    x;
    y;
    r;
    constructor() {
        this.log = "";
    }
    check(x, y, r) {
        this.log = "";
        if (!this.checkForNull(x, y, r))
            return {
                allOk: false,
                log: "Заполните все поля формы"
            };
        return {
            allOk: this.checkX(x) && this.checkY(y) && this.checkR(r),
            log: this.log
        };
    }


    checkForNull(x, y, r){
        return (x || x === 0) && (y || y === 0) && (r || r === 0);
    }
    checkX(x){
        if (!/^-?\d+(\.\d+)?$/.test(x)){
            this.log = "X должен содержать число";
            return false;
        }
        const numX = Number(x); // временная переменная для проверки диапазона
        this.x = x; // сохраняем как строку
        if (isNaN(numX)) {
            this.log = "X нужно ввести";
            return false;
        }
        if (-3 <= numX && numX <= 5)
            return true;
        else {
            this.log = "Значение X должно быть от -3 до 5"
            return false;
        }
    }



    checkY(y) {
        if (!/^-?\d+(\.\d+)?$/.test(y)){
            this.log = "Y должен содержать число"
            return false;
        }
        const numY = Number(y); // временная переменная чтобы сохранить полное число
        this.y = y;
        if (isNaN(numY)) {
            this.log = "Y нужно ввести"
            return false;
        }
        if (-3 <= numY && numY <= 5)
            return true;
        else {
            this.log = "Значение Y должно быть от -3 до 5"
            return false;
        }
    }

    checkR(r) {
        const numR = parseInt(r, 10); // временная переменная для проверки
        this.r = r;
        if ([1, 2, 3, 4, 5].includes(numR))
            return true;
        else {
            this.log = "R нужно выбрать"
            return false;
        }
    }

    getCoords(){
        return{
            x: this.x.toString(),  // явное преобразование в строку
            y: this.y.toString(),
            r: this.r.toString()
        };
    }
}
