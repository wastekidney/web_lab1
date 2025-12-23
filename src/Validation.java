import java.util.Arrays;
import java.math.BigDecimal;

public class Validation {
    public boolean validate(BigDecimal x, BigDecimal y, BigDecimal r) {

        if (checkX(x) && checkY(y) && checkR(r) && checkForNull(x, y, r)) {
            return true;
        }
        return false;

    }


    public boolean checkForNull(BigDecimal x, BigDecimal y, BigDecimal r) {
        return x != null && y != null && r != null;
    }

    public boolean checkX(BigDecimal  x) {
        BigDecimal minX = new BigDecimal(-3);
        BigDecimal maxX = new BigDecimal(5);
        ;
        return x.compareTo(minX) >= 0 && x.compareTo(maxX) <= 0;
    }

    public boolean checkY(BigDecimal y) {
        BigDecimal minY = new BigDecimal(-3);
        BigDecimal maxY = new BigDecimal(5);
        return y.compareTo(minY) >= 0 && y.compareTo(maxY) <= 0;
    }


    public boolean checkR(BigDecimal r) {
        // Проверяем, что дробная часть = 0
        BigDecimal remainder = r.remainder(BigDecimal.ONE);
        if (remainder.compareTo(BigDecimal.ZERO) != 0) {
            return false;
        }

        // Проверяем диапазон 1-5
        int rInt = r.intValue();
        return rInt >= 1 && rInt <= 5;
    }

}

