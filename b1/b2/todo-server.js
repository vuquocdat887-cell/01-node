const http = require("http");
const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "todos.json");

if (!fs.existsSync(filePath)) {
  fs.writeFileSync(filePath, "[]");
}

function readTodos() {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function saveTodos(todos) {
  fs.writeFileSync(filePath, JSON.stringify(todos));
}

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });

  res.end(JSON.stringify(data));
}

async function getRequestBody(req) {
  let body = "";

  for await (const chunk of req) {
    body += chunk;
  }

  return JSON.parse(body);
}

function isValidTodo(todo) {
  return (
    typeof todo.title === "string" &&
    todo.title.trim() !== "" &&
    typeof todo.completed === "boolean" &&
    ["low", "medium", "high"].includes(todo.priority)
  );
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (req.method === "GET" && pathname === "/todos") {
    let todos = readTodos();

    const completed = url.searchParams.get("completed");

    if (completed !== null) {
      if (completed !== "true" && completed !== "false") {
        return sendJSON(res, 400, {
          message: "completed phải là true hoặc false",
        });
      }

      todos = todos.filter((todo) => todo.completed === (completed === "true"));
    }

    return sendJSON(res, 200, todos);
  }

  if (req.method === "GET" && pathname === "/stats") {
    const todos = readTodos();

    const total = todos.length;

    const completed = todos.filter((todo) => todo.completed === true).length;

    const uncompleted = total - completed;

    return sendJSON(res, 200, {
      total,
      completed,
      uncompleted,
    });
  }

  if (pathname.startsWith("/todos/")) {
    const id = Number(pathname.split("/")[2]);

    if ( id <= 0) {
      return sendJSON(res, 400, {
        message: "ID không hợp lệ",
      });
    }

    let todos = readTodos();

    const index = todos.findIndex((todo) => todo.id === id);

    if (index === -1) {
      return sendJSON(res, 404, {
        message: "Không tìm thấy công việc",
      });
    }

    if (req.method === "GET") {
      return sendJSON(res, 200, todos[index]);
    }

    if (req.method === "PUT") {
      try {
        const body = await getRequestBody(req);

        if (!isValidTodo(body)) {
          return sendJSON(res, 400, {
            message: "Dữ liệu công việc không hợp lệ",
          });
        }

        todos[index] = {
          id: id,
          title: body.title.trim(),
          completed: body.completed,
          priority: body.priority,
        };

        saveTodos(todos);

        return sendJSON(res, 200, {
          message: "Cập nhật thành công",
          data: todos[index],
        });
      } catch (error) {
        return sendJSON(res, 400, {
          message: "JSON không hợp lệ",
        });
      }
    }

    if (req.method === "DELETE") {
      todos.splice(index, 1);

      saveTodos(todos);

      return sendJSON(res, 200, {
        message: "Xóa công việc thành công",
      });
    }

    return sendJSON(res, 405, {
      message: "Method không được hỗ trợ",
    });
  }

  if (req.method === "POST" && pathname === "/todos") {
    try {
      const body = await getRequestBody(req);

      if (!isValidTodo(body)) {
        return sendJSON(res, 400, {
          message: "Dữ liệu công việc không hợp lệ",
        });
      }

      const todos = readTodos();

      const newId =
        todos.length > 0 ? todos.length + 1 : 1;

      const newTodo = {
        id: newId,
        title: body.title.trim(),
        completed: body.completed,
        priority: body.priority,
      };

      todos.push(newTodo);

      saveTodos(todos);

      return sendJSON(res, 201, {
        message: "Thêm công việc thành công",
        data: newTodo,
      });
    } catch (error) {
      return sendJSON(res, 400, {
        message: "JSON không hợp lệ",
      });
    }
  }

  sendJSON(res, 404, {
    message: "Route không tồn tại",
  });
});

server.listen(3000, () => {
  console.log("Todo server running at http://localhost:3000");
});
