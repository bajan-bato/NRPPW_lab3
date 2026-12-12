// Postavke
// Ekran
const PROPORTION = 16/9
const HEIGHT = 720
const WIDTH = HEIGHT * PROPORTION

// Obrub
const STROKE_WIDTH = 5
const BEVEL = 3

// Cigle
const BRICK_ROWS = 5
const BRICK_COLS = 10
const BRICK_GAP_X = 30
const BRICK_WIDTH = WIDTH / BRICK_COLS - BRICK_GAP_X
const BRICK_HEIGHT = HEIGHT / 12 - 30
const BRICK_STEP_Y = HEIGHT / 15
const BRICK_TOP = 50
const BRICK_COLORS = [
    "rgb(153, 51, 0)",
    "rgb(255, 0, 0)",
    "rgb(255, 153, 204)",
    "rgb(0, 255, 0)",
    "rgb(255, 255, 153)"
]

// Igrač ili ti ga palica
const PLAYER_WIDTH = WIDTH / 6
const PLAYER_HEIGHT = HEIGHT / 50
const PLAYER_SPEED = 10
const PLAYER_COLOR = "#CCCCCC"

// Loptica
const BALL_SIZE = 20
const BALL_SPEED = 3.5
const MAX_BALL_SPEED = 7
const CORNER_SPEEDUP = 1.15
const CORNER_TOLERANCE = 2
const BOUNCE_ANGLE = Math.PI / 3
const BALL_COLOR = "#EEEEEE"

const BEST_KEY = "breakoutBest"

// 3D bevel efekt
// gornja i lijeva ploha -> svjetle, donja i desna -> tamne
function draw3D(ctx, x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)

    ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
    ctx.beginPath()
    ctx.moveTo(x, y + h)
    ctx.lineTo(x, y)
    ctx.lineTo(x + w, y)
    ctx.lineTo(x + w - BEVEL, y + BEVEL)
    ctx.lineTo(x + BEVEL, y + BEVEL)
    ctx.lineTo(x + BEVEL, y + h - BEVEL)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
    ctx.beginPath()
    ctx.moveTo(x + w, y)
    ctx.lineTo(x + w, y + h)
    ctx.lineTo(x, y + h)
    ctx.lineTo(x + BEVEL, y + h - BEVEL)
    ctx.lineTo(x + w - BEVEL, y + h - BEVEL)
    ctx.lineTo(x + w - BEVEL, y + BEVEL)
    ctx.closePath()
    ctx.fill()
}

// Zabijanje loptice u druge objekte
// 1 -> zabila se, 0 -> nije se zabila
function collision(brick, ball) {
    // Utvrđivanje sudara
    if (
        brick.x <= ball.x + ball.r &&
        brick.x + brick.width >= ball.x &&
        brick.y <= ball.y + ball.r &&
        brick.y + brick.height >= ball.y
    )
    {
        // Provjera koju stranu cigle je lopta udarila
        const overlap_left = ball.x + ball.r - brick.x
        const overlap_right = brick.x + brick.width - ball.x
        const overlap_top = ball.y + ball.r - brick.y
        const overlap_bottom = brick.y + brick.height - ball.y

        const minX = Math.min(overlap_left, overlap_right)
        const minY = Math.min(overlap_bottom, overlap_top)

        // ukupna brzina loptice
        const speed = Math.sqrt(Math.pow(ball.speed_x, 2) + Math.pow(ball.speed_y, 2))

        // Loptica udara palicu i mijenja kut ovisno o tome koju stranu palice je udarila
        if (brick.type == "player") {
            if (overlap_top <= ball.speed_y) {
                // side provjeri koju stranu palice je lopta udarila
                const side = Math.max(-1, Math.min(1, (ball.x + ball.r / 2 - (brick.x + brick.width / 2)) / (brick.width / 2)))
                const angle = side * BOUNCE_ANGLE
                ball.speed_x = speed * Math.sin(angle)
                ball.speed_y = -speed * Math.cos(angle)
                ball.y = brick.y - ball.r
            }
            else {
                if (overlap_left < overlap_right) {
                    ball.speed_x = -Math.abs(ball.speed_x)
                    ball.x = brick.x - ball.r
                }
                else {
                    ball.speed_x = Math.abs(ball.speed_x)
                    ball.x = brick.x + brick.width
                }
                ball.speed_y = Math.abs(ball.speed_y)
            }
            return 1
        }

        // Zabijanje u ciglu
        const corner = Math.abs(minX - minY) <= CORNER_TOLERANCE

        if (corner || minX < minY) {
            if (overlap_left < overlap_right) {
                ball.speed_x = -Math.abs(ball.speed_x)
                ball.x = brick.x - ball.r
            }
            else {
                ball.speed_x = Math.abs(ball.speed_x)
                ball.x = brick.x + brick.width
            }
        }
        if (corner || minX >= minY) {
            if (overlap_bottom < overlap_top) {
                ball.speed_y = Math.abs(ball.speed_y)
                ball.y = brick.y + brick.height
            }
            else {
                ball.speed_y = -Math.abs(ball.speed_y)
                ball.y = brick.y - ball.r
            }
        }
        if (corner) {
            const new_speed = Math.min(speed * CORNER_SPEEDUP, MAX_BALL_SPEED)
            ball.speed_x *= new_speed / speed
            ball.speed_y *= new_speed / speed
        }
        return 1
    }
    return 0
}

// Objekt u igri: lopta, cigla ili palica
// Loptica ima "radijus" r, cigle i palica imaju visinu i širinu
var element = {
    x: 0,
    y: 0,
    width: BRICK_WIDTH,
    height: BRICK_HEIGHT,
    speed_x: 0,
    speed_y: 0,
    type: "brick",
    r: 0,
    color: "#FFFFFF",
    set : function(x, y, width, height, speed_x, speed_y, type) {
        this.x = x
        this.y = y
        this.width = width > 0 ? width : BRICK_WIDTH
        this.height = height > 0 ? height : BRICK_HEIGHT
        this.speed_x = speed_x
        this.speed_y = speed_y
        this.type = type
    }
}

// Stvaranje početnih 50 cigli
function add_bricks() {
    let bricks = []
    for (let j = 0; j < BRICK_ROWS; j++) {
        for (let i = 0; i < BRICK_COLS; i++) {
            const brick = Object.create(element)
            brick.set(i * (WIDTH / BRICK_COLS) + BRICK_GAP_X / 2, BRICK_TOP + j * BRICK_STEP_Y, 0, 0, 0, 0, "brick")
            brick.color = BRICK_COLORS[j % BRICK_COLORS.length]
            bricks.push(brick)
        }
    }
    return bricks
}

// Kontrola toka igre
var myGameArea = {
    canvas : document.createElement("canvas"),
    bricks : [],
    player : Object.create(element),
    ball   : Object.create(element),
    state  : "welcome",
    score  : 0,
    best   : 0,
    keys   : { left: false, right: false },

    // Postavljanje canvasa i početni ekran
    start : function() {
        this.canvas.id = "gameCanvas"
        this.canvas.style.display = "flex"
        this.canvas.style.margin = "50px"
        this.canvas.style.justifySelf = "center"
        this.canvas.width = WIDTH
        this.canvas.height = HEIGHT
        this.ctx = this.canvas.getContext("2d")
        document.body.insertBefore(this.canvas, document.body.childNodes[0])

        this.best = parseInt(localStorage.getItem(BEST_KEY)) || 0
        this.welcome()
    },
    // Prikaz prije početka same igre
    welcome : function() {
        this.clear()
        this.drawBorder()

        this.ctx.fillStyle = "#FFFFFF"
        this.ctx.textAlign = "center"
        this.ctx.font = "bold 36px Helvetica, Verdana"
        this.ctx.textBaseline = "middle"
        this.ctx.fillText("BREAKOUT", WIDTH / 2, HEIGHT / 2)
        this.ctx.font = "bold italic 18px Helvetica, Verdana"
        this.ctx.textBaseline = "top"
        this.ctx.fillText("Press SPACE to begin", WIDTH / 2, HEIGHT / 2 + 18 + 10)
    },
    // Ponovno postavljanje svega kada se ponavlja igra
    reset : function() {
        this.bricks = add_bricks()
        this.score = 0

        // Igrač
        this.player.set(WIDTH / 2 - PLAYER_WIDTH / 2, HEIGHT - 30, PLAYER_WIDTH, PLAYER_HEIGHT, 0, 0, "player")

        // Stavljanje lopte na sredinu palice
        this.ball.r = BALL_SIZE
        this.ball.x = this.player.x + PLAYER_WIDTH / 2 - BALL_SIZE / 2
        this.ball.y = this.player.y - BALL_SIZE
        this.ball.speed_x = (Math.random() < 0.5 ? -1 : 1) * BALL_SPEED
        this.ball.speed_y = -BALL_SPEED
    },
    // Pokretanje igre -> postavljanje svega i zvanje loop() funkcije
    play : function() {
        this.reset()
        this.state = "playing"
        // MAX FPS je 120, ujedno i brzina igre
        this.interval = setInterval(() => this.loop(), 1000 / 120)
    },
    // Dokle god se igra, zove se update() funkcija 
    loop : function() {
        if (this.state !== "playing")
            return
        this.update()
        if (this.state == "playing")
            this.draw()
    },
    // Računanje novog stanja igre
    update : function() {
        const ball = this.ball
        const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)

        // Kretanje igrača
        if (this.player.x <= STROKE_WIDTH && dir == -1)
            this.player.x = STROKE_WIDTH
        else if (this.player.x + PLAYER_WIDTH >= WIDTH - STROKE_WIDTH && dir == 1)
            this.player.x = WIDTH - PLAYER_WIDTH - STROKE_WIDTH
        else
            this.player.x += dir * PLAYER_SPEED

        // Kretanje loptice
        ball.x += ball.speed_x
        ball.y += ball.speed_y

        // Odbijanje loptice od rubova
        if (ball.x <= STROKE_WIDTH) {
            ball.x = STROKE_WIDTH
            ball.speed_x = Math.abs(ball.speed_x)
        }
        else if (ball.x >= WIDTH - STROKE_WIDTH - ball.r) {
            ball.x = WIDTH - STROKE_WIDTH - ball.r
            ball.speed_x = -Math.abs(ball.speed_x)
        }
        if (ball.y <= STROKE_WIDTH) {
            ball.y = STROKE_WIDTH
            ball.speed_y = Math.abs(ball.speed_y)
        }

        // Ako se loptica zabije u ciglu, obriše ju i poveća rezultat
        const hit = this.bricks.findIndex(brick => collision(brick, ball) == 1)
        if (hit !== -1) {
            this.bricks.splice(hit, 1)
            this.score++
            if (this.score > this.best) {
                this.best = this.score
                localStorage.setItem(BEST_KEY, this.best)
            }
        }
        
        // Provjera sudara sa palicom
        collision(this.player, ball)

        if (ball.y > HEIGHT)
            this.end("GAME OVER")
        else if (this.bricks.length == 0)
            this.end("YOU WIN!")
    },

    // Kraj igre
    end : function(text) {
        this.state = "over"
        this.draw()

        this.ctx.textAlign = "center"
        this.ctx.fillStyle = "#FFFF00"
        this.ctx.font = "bold 40px Helvetica, Verdana"
        this.ctx.textBaseline = "middle"
        this.ctx.fillText(text, WIDTH / 2, HEIGHT / 2)
        this.ctx.fillStyle = "#FFFFFF"
        this.ctx.font = "bold italic 18px Helvetica, Verdana"
        this.ctx.textBaseline = "top"
        this.ctx.fillText("Press SPACE to play again", WIDTH / 2, HEIGHT / 2 + 20 + 10)

        // JAKO bitno (da igra ne počne ubrzavati između rundi)
        clearInterval(this.interval)
    },

    // Crtanje scene, zove se nakon svakog update-a stanja igre
    draw : function() {
        this.clear()
        this.drawBorder()

        this.bricks.forEach(brick => draw3D(this.ctx, brick.x, brick.y, brick.width, brick.height, brick.color))
        draw3D(this.ctx, this.player.x, this.player.y, this.player.width, this.player.height, PLAYER_COLOR)
        draw3D(this.ctx, this.ball.x, this.ball.y, this.ball.r, this.ball.r, BALL_COLOR)

        // Bodovi
        this.ctx.fillStyle = "#FFFFFF"
        this.ctx.font = "bold 20px Helvetica, Verdana"
        this.ctx.textBaseline = "top"
        this.ctx.textAlign = "left"
        this.ctx.fillText("Score: " + this.score, STROKE_WIDTH + 10, STROKE_WIDTH + 10)
        this.ctx.textAlign = "right"
        this.ctx.fillText("Best: " + this.best, WIDTH - STROKE_WIDTH - 10, STROKE_WIDTH + 10)
    },

    // Obrub ekrana
    drawBorder : function() {
        this.ctx.lineWidth = STROKE_WIDTH
        this.ctx.strokeStyle = "#FFFFFF"
        this.ctx.strokeRect(STROKE_WIDTH / 2, STROKE_WIDTH / 2, WIDTH - STROKE_WIDTH, HEIGHT - STROKE_WIDTH)
    },

    // Brisanje ekrana
    clear : function() {
        this.ctx.fillStyle = "#000000"
        this.ctx.fillRect(0, 0, WIDTH, HEIGHT)
    }
}

// Space za početak igre, kontrola palice
document.addEventListener("keydown", e => {
    if (e.code == "Space" || e.key.startsWith("Arrow"))
        e.preventDefault()

    if (e.code == "Space" && myGameArea.state !== "playing")
        myGameArea.play()

    const key = e.key.toLowerCase()
    if (key == "d" || e.key == "ArrowRight")
        myGameArea.keys.right = true
    else if (key == "a" || e.key == "ArrowLeft")
        myGameArea.keys.left = true
})
document.addEventListener("keyup", e => {
    const key = e.key.toLowerCase()
    if (key == "d" || e.key == "ArrowRight")
        myGameArea.keys.right = false
    else if (key == "a" || e.key == "ArrowLeft")
        myGameArea.keys.left = false
})
