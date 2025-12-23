import Validate from './validate.js';

// Константы для графика (из SVG)
const GRAPH_CENTER_X = 300;
const GRAPH_CENTER_Y = 300;
const GRAPH_SCALE = 200; // пикселей на единицу R

// Функция для отрисовки точки на графике
function drawPoint(x, y, r, hit, isCurrent = false, id = null) {
    const svg = document.querySelector('.graphSVG');
    if (!svg) return;

    // Проверяем, что R не равен 0 (чтобы избежать деления на 0)
    if (Number(r) === 0 || isNaN(Number(r))) {
        console.error('Некорректное значение R:', r);
        return;
    }

    // Вычисляем координаты точки на SVG, преобразуем координаты в пиксели
    const cx = GRAPH_CENTER_X + Number(x) * (GRAPH_SCALE / Number(r));
    const cy = GRAPH_CENTER_Y - Number(y) * (GRAPH_SCALE / Number(r));

    // Проверяем, находится ли точка в пределах SVG
    if (cx < 0 || cx > 650 || cy < 0 || cy > 650) {
        console.warn('Точка выходит за пределы графика:', {x, y, r, cx, cy});
        return;
    }

    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', String(cx)); // x координата центра
    circle.setAttribute('cy', String(cy)); // y координата центра
    circle.setAttribute('r', isCurrent ? '5' : '3'); // радиус точки
    circle.setAttribute('fill', hit ? '#00FF00' : '#FF0000'); // Зеленый для попаданий, красный для промахов
    circle.setAttribute('stroke', isCurrent ? '#000000' : (hit ? '#006400' : '#8B0000'));
    circle.setAttribute('stroke-width', isCurrent ? '1.5' : '1');
    circle.setAttribute('fill-opacity', isCurrent ? '0.9' : '0.7');
    circle.setAttribute('data-x', String(x));
    circle.setAttribute('data-y', String(y));
    circle.setAttribute('data-r', String(r));
    circle.setAttribute('data-hit', String(hit));

    if (id) {
        circle.setAttribute('id', id);
    }

    // Добавляем класс для идентификации точек
    circle.classList.add('graph-point');
    if (isCurrent) {
        circle.classList.add('current-point');
    }

    // Добавляем всплывающую подсказку
    circle.setAttribute('title', `X=${x}, Y=${y}, R=${r}, ${hit ? 'Попали!' : 'Промах'}`);

    svg.appendChild(circle);
    return circle;
}

// Функция для удаления всех точек с графика
function clearGraphPoints() {
    const points = document.querySelectorAll('.graph-point');
    points.forEach(point => {
        if (!point.classList.contains('current-point')) {
            point.remove();
        }
    });
}




function drawPointsFromHistory(history, currentR = null) {
    const oldPoints = document.querySelectorAll('.graph-point:not(.current-point)');
    oldPoints.forEach(point => point.remove());
    let pointsDrawn = 0;
    let pointsSkipped = 0;

    history.forEach((res, index) => {
        const x = Number(res.x);
        const y = Number(res.y);
        const r = Number(res.r);
        const hit = res.result === true || res.result === 'true';

        if (isNaN(x) || isNaN(y) || isNaN(r) || r === 0) {
            pointsSkipped++;
            return;
        }

        if (currentR !== null && Math.abs(r - Number(currentR)) > 0.001) {
            return;
        }

        drawPoint(x, y, r, hit, false, `point_${index}`);
        pointsDrawn++;
    });

    // Обновляем лог графика
    const graphLog = document.getElementById('graph-log');
    if (graphLog) {
        if (currentR !== null) {
            graphLog.textContent = `Отображено точек для R=${currentR}: ${pointsDrawn}`;
        } else {
            graphLog.textContent = `Отображено всех точек: ${pointsDrawn}`;
        }
    }
}


// Функция для обновления текущей точки
function updateCurrentPoint(x, y, r, hit) {
    // Удаляем предыдущую текущую точку
    const oldCurrentPoint = document.querySelector('.current-point');
    if (oldCurrentPoint) {
        oldCurrentPoint.remove();
    }

    // Скрываем стандартный dot
    const dot = document.getElementById('dot');
    if (dot) {
        dot.setAttribute('visibility', 'hidden');
    }

    // Рисуем новую текущую точку
    if (!isNaN(Number(x)) && !isNaN(Number(y)) && !isNaN(Number(r)) && Number(r) !== 0) {
        drawPoint(Number(x), Number(y), Number(r), hit, true, 'current-point');
    }
}


function loadHistoryFromServer(currentR = null) {
    fetch('http://localhost:8080/fcgi-bin/server.jar', {
        method: 'GET'
    })
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ошибка ${response.status}`);
            return response.json();
        })
        .then(history => {
            renderTable(history); // Заполняем таблицу историей с сервера
            drawPointsFromHistory(history, currentR);
        })
        .catch(err => {
            console.error('Ошибка загрузки истории:', err);
            document.getElementById("input-log").innerText = `Ошибка загрузки истории: ${err.message}`;
        });
}



const validator = new Validate();

let x, y, r;

const table = document.getElementById("result-table");



document.getElementById('send-button').addEventListener('click', function (event) {
    event.preventDefault();
    document.getElementById("input-log").innerText = "Отправка...";

    let x = document.getElementById('x-input').value.trim();
    x = x.replace(',', '.');

    let y = document.getElementById('y-input').value.trim();
    y = y.replace(',', '.');

    const selectedRadio = document.querySelector('input[name="r"]:checked');
    let r = selectedRadio ? selectedRadio.value : undefined;

    const check = validator.check(x, y, r);

    if (check.allOk) {
        console.log('Отправка данных:', { x, y, r });

        const params = new URLSearchParams({
            x: x.toString(),
            y: y.toString(),
            r: r.toString()
        });

        fetch(`http://localhost:8080/fcgi-bin/server.jar?${params.toString()}`, {
            method: 'GET'
        })
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ошибка ${response.status}`);
                return response.json();
            })
            .then(history => {
                renderTable(history); // Заполняем таблицу историей с сервера
                drawPointsFromHistory(history, r);

                // Обновляем текущую точку
                if (history.length > 0) {
                    const lastResult = history[history.length - 1]; // последняя строка истории
                    const hit = lastResult.result === true || lastResult.result === 'true'; // попали или нет
                    updateCurrentPoint(lastResult.x, lastResult.y, lastResult.r, hit);
                }

                document.getElementById("input-log").innerText = '';

                const resultBlock = document.querySelector('.result-block');
                resultBlock.scrollTop = resultBlock.scrollHeight;
            })
            .catch(err => {
                console.error('Ошибка:', err);
                document.getElementById("input-log").innerText = `Ошибка: ${err.message}`;
            });

    } else {
        document.getElementById("input-log").innerText = check.log;
    }
});


// Обновленная функция очистки
function clear() {
    // Отправляем DELETE запрос на сервер
    fetch('http://localhost:8080/fcgi-bin/server.jar', {
        method: 'DELETE'
    })
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ошибка ${response.status}`);
            return response.json();
        })
        .then(history => {
            // history = []
            renderTable(history);
            drawPointsFromHistory(history);

            // Очищаем график
            clearGraphPoints();

            // Удаляем текущую точку
            const oldCurrentPoint = document.querySelector('.current-point');
            if (oldCurrentPoint) {
                oldCurrentPoint.remove();
            }

            x = undefined;
            y = undefined;
            r = undefined;

            document.getElementById('x-input').value = '';
            document.getElementById('y-input').value = '';
            const radioR = document.querySelectorAll('input[name="r"]');
            radioR.forEach(radio => {
                radio.checked = false;
            });

            document.getElementById("input-log").innerText = '';
            const graphLog = document.getElementById('graph-log');
            if (graphLog) {
                graphLog.textContent = '';
            }

            localStorage.removeItem('currentR');
        })
        .catch(err => {
            console.error('Ошибка очистки:', err);
            document.getElementById("input-log").innerText = `Ошибка: ${err.message}`;
        });
}

document.getElementById("clear").addEventListener("click", clear);


function renderTable(history) {
    const tbody = document.querySelector('#result-table tbody');
    tbody.innerHTML = ''; // Очищаем таблицу

    history.forEach(res => {
        const row = document.createElement('tr');

        const isHit = document.createElement('td');
        const tdX = document.createElement('td');
        const tdY = document.createElement('td');
        const tdR = document.createElement('td');
        const time = document.createElement('td');
        const worktime = document.createElement('td');

        const hit = res.result === true || res.result === 'true';
        isHit.innerText = hit ? 'Попали!' : 'Неудача!';
        isHit.style.color = hit ? 'green' : 'red';
        tdX.innerText = res.x;
        tdY.innerText = res.y;
        tdR.innerText = res.r;
        time.innerText = res.time;
        worktime.innerText = res.workTime;

        row.append(isHit, tdX, tdY, tdR, time, worktime);
        tbody.appendChild(row);
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const savedR = localStorage.getItem('currentR');
    if (savedR) {
        r = savedR;
        const radioToSelect = document.querySelector(`input[name="r"][value="${savedR}"]`);
        if (radioToSelect) {
            radioToSelect.checked = true;
        }
        loadHistoryFromServer(savedR);
    } else {
        loadHistoryFromServer();
    }
});

// Обработчик R
const radioR = document.querySelectorAll('input[type="radio"][name="r"]');
radioR.forEach(radio => {
    radio.addEventListener('change', function () {
        if (this.checked) {
            r = this.value;
            localStorage.setItem('currentR', r);
            loadHistoryFromServer(r);
        }
    });
});







