import java.math.BigDecimal;
import java.math.MathContext;

public class Check {
    public boolean getAnswer(BigDecimal x, BigDecimal y, BigDecimal r) {
        return checkCircle(x, y, r) || checkRectangle(x, y, r) || checkTriangle(x, y, r);
    }

    public boolean checkRectangle(BigDecimal x, BigDecimal y, BigDecimal r) {
//        x >= 0 && x <= (float) r /2 && y >= 0 && y <= r;
        return x.compareTo(BigDecimal.ZERO) >= 0
                && x.compareTo(r.divide(new BigDecimal(2), MathContext.DECIMAL128)) <= 0
                && y.compareTo(BigDecimal.ZERO) >= 0
                && y.compareTo(r) <= 0;
    }

    public boolean checkCircle(BigDecimal x, BigDecimal y, BigDecimal r) {
//        x >= 0 && y <= 0 && Math.sqrt(x*x + y*y) <= (float)r/2;
        if (x.compareTo(BigDecimal.ZERO) >= 0 && y.compareTo(BigDecimal.ZERO) <= 0) {

            BigDecimal xSquared = x.multiply(x);
            BigDecimal ySquared = y.multiply(y);
            BigDecimal sum = xSquared.add(ySquared);

            BigDecimal sqrt = sqrt(sum);

            // r/2
            BigDecimal halfR = r.divide(new BigDecimal(2), MathContext.DECIMAL128);

            return sqrt.compareTo(halfR) <= 0;
        }
        return false;
    }

    private BigDecimal sqrt(BigDecimal value) {
        return new BigDecimal(Math.sqrt(value.doubleValue()), MathContext.DECIMAL128);
    }

    public boolean checkTriangle(BigDecimal x, BigDecimal y, BigDecimal r) {
//        x <= 0 && y <= 0 && r >= y - 2*x ;
        if (x.compareTo(BigDecimal.ZERO) <= 0 && y.compareTo(BigDecimal.ZERO) <= 0) {
            // y - 2x
            BigDecimal twoX = x.multiply(new BigDecimal(2));
            BigDecimal yMinus2X = y.subtract(twoX);

            // r >= y - 2x
            return r.compareTo(yMinus2X) >= 0;
        }
        return false;


    }

}