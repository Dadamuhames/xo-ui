let ID;

let currentGameId;

const gameXos = JSON.parse(localStorage.getItem("gameXos")) || {};
const gameMaps = JSON.parse(localStorage.getItem("gameMaps")) || {};
const gameWaits = JSON.parse(localStorage.getItem("gameWaits")) || {};



function initWebsocket(name) {
    ws = new WebSocket("wss://xosocket.ivybek.com/ws");

    const userList = document.getElementById('user-list');

    ws.onopen = () => {
        localStorage.setItem("name", name);

        ws.send(`register:${name}`);
    }

    ws.onclose = function() { ws = null; }

    ws.onmessage = function(evt) {
        console.log("EVT DATA: ", evt.data.trim())

        const evtData = JSON.parse(evt.data.trim());

        if (evtData?.messageType == 0) {
            const user = evtData?.user;

            const exists = document.querySelector(`.user[data-id="${user.id}"]`)

            if (exists) return;

            const userCard = `<button class="user" data-id="${user.id}">${user.name}</button>`;
            userList.innerHTML += userCard;

            updateOncliks(ws);

        } else if (evtData?.messageType == 1) {
            let gameId = evtData.toUserId;

            if (evtData.fromUserId != ID) {
                const userCard = document.querySelector(`.user[data-id="${evtData.fromUserId}"]`);
                userCard.classList.add("new-game");
                gameId = evtData.fromUserId;
            }

            gameXos[gameId] = {};
            gameXos[gameId]["opp"] = evtData?.xo;
            gameXos[gameId]["me"] = evtData?.xo == "X" ? "O" : "X";
            gameMaps[gameId] = [];
            gameWaits[gameId] = evtData.xo == "X";


            localStorage.setItem("gameXos", JSON.stringify(gameXos));
            localStorage.setItem("gameMaps", JSON.stringify(gameMaps));

            if (evtData.fromUserId == ID) {
                showGameMap(gameId);
            }

        } else if (evtData?.messageType == 3) {
            ID = evtData?.user?.id;

            for (let user of evtData?.users) {
                const exists = document.querySelector(`.user[data-id="${user.id}"]`)

                if (exists != null) continue;

                const userCard = `<button class="user" data-id="${user.id}">${user.name}</button>`;
                userList.innerHTML += userCard;

                updateOncliks(ws);
            }

        } else if (evtData?.messageType == 2) {
            gameWaits[evtData?.fromUserId] = false;
            const fromUserId = evtData?.fromUserId;

            gameMaps[fromUserId].push({
                row: evtData?.row,
                col: evtData?.col,
                xo: gameXos[fromUserId]["opp"]
            });


            localStorage.setItem("gameWaits", JSON.stringify(gameWaits));
            localStorage.setItem("gameMaps", JSON.stringify(gameMaps));

            if (fromUserId != ID && fromUserId == currentGameId) {
                const btn = document.querySelector(
                    `.box[data-col="${evtData?.col}"][data-row="${evtData?.row}"]`
                );

                btn.innerHTML = gameXos[fromUserId]["opp"];
                btn.disabled = true;
            }
        } else if (evtData?.messageType == 4) {
            const myXO = gameXos[evtData.gameId]["me"];

            let winMessage = "CONGRATULATIONS! U WON!";

            if (evtData.winner == "N") {
                winMessage = "BOTH SUCK!"
            } else if (myXO != evtData.winner) {
                winMessage = "U LOST! SUCK DICK!"
            }


            alert(winMessage)

            delete gameXos[evtData.gameId]
            delete gameMaps[evtData.gameId]
            delete gameWaits[evtData.gameId]

            localStorage.setItem("gameXos", JSON.stringify(gameXos));
            localStorage.setItem("gameMaps", JSON.stringify(gameMaps));
            localStorage.setItem("gameWaits", JSON.stringify(gameWaits));

            const gameScreen = document.getElementById("gameScreen");
            gameScreen.style.display = "none";
        }
    }

    ws.onerror = function(evt) {
        console.log("ERROR: " + evt.data);
    }
    return ws;
};

window.addEventListener("load", function() {
    const name = localStorage.getItem("name") || prompt("enter name: ");

    var ws = initWebsocket(name);

    let boxes = document.querySelectorAll(".box");

    boxes.forEach((box) => {
        box.onclick = () => {
            if (!ws || gameWaits[currentGameId]) return false;

            ws.send(JSON.stringify({
                "messageType": 2,
                "fromUserId": ID,
                "toUserId": Number.parseInt(currentGameId),
                "col": Number.parseInt(box.dataset.col),
                "row": Number.parseInt(box.dataset.row),
                "xo": gameXos[currentGameId]["me"]
            }));

            box.innerHTML = gameXos[currentGameId]["me"];
            box.disabled = true;
            gameWaits[currentGameId] = true;

            gameMaps[currentGameId].push({
                row: Number.parseInt(box.dataset.row),
                col: Number.parseInt(box.dataset.col),
                xo: gameXos[currentGameId]["me"]
            });


            localStorage.setItem("gameWaits", JSON.stringify(gameWaits));
            localStorage.setItem("gameMaps", JSON.stringify(gameMaps));
        }
    });

});


const updateOncliks = (ws) => {
    let users = this.document.querySelectorAll(".user");

    users.forEach((user) => {
        user.onclick = () => {
            currentGameId = user.dataset.id;

            user.classList.remove("new-game");

            if (currentGameId in gameXos) {
                showGameMap(currentGameId);
            } else {
                ws.send("start:" + JSON.stringify({
                    "fromUserId": ID,
                    "toUserId": Number.parseInt(currentGameId)
                }))
            }
        }
    });
}


const showGameMap = (id) => {
    const gameScreen = document.getElementById("gameScreen");

    clearBoxes();

    gameScreen.style.display = "block";

    let boxes = document.querySelectorAll(".box");

    document.getElementById("game-title").innerText = `You are playing for ${gameXos[id]["me"]}`

    boxes.forEach((box) => {
        box.disabled = false;
    })

    let gameMap = gameMaps[`${id}`]

    for (let item of gameMap) {
        const row = item.row;
        const col = item.col;

        const btn = document.querySelector(`.box[data-row="${row}"][data-col="${col}"]`);

        btn.innerHTML = item.xo;
        btn.disabled = true;
    }
}


const clearBoxes = () => {
    let boxes = document.querySelectorAll(".box");
    boxes.forEach((box) => box.innerHTML = "")
}
