const http = require("http");

const products = [
  { id: 1, name: "Laptop", price: 20000000, category: "electronics" },
  { id: 2, name: "Phone", price: 12000000, category: "electronics" },
  { id: 3, name: "Book", price: 100000, category: "education" },
  { id: 4, name: "Keyboard", price: 500000, category: "electronics" },
  { id: 5, name: "Table", price: 2000000, category: "furniture" },
];

function sendJSON(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (req.method === "GET" && pathname === "/products") {
    let result = [...products];

    const category = url.searchParams.get("category");

    if (category) {
      result = result.filter((p) => p.category === category);
    }

    const maxPrice = url.searchParams.get("maxPrice");

    if (maxPrice !== null) {
      const price = Number(maxPrice);

      if (price < 0) {
        return sendJSON(res, 400, {
          message: "maxPrice không hợp lệ",
        });
      }

      result = result.filter((p) => p.price <= price);
    }

    return sendJSON(res, 200, result);
  }

  if (req.method === "GET" && pathname.startsWith("/products/")) {
    const id = Number(pathname.split("/")[2]);

    if ( id <= 0) {
      return sendJSON(res, 400, {
        message: "ID không hợp lệ",
      });
    }

    const product = products.find((p) => p.id === id);

    if (!product) {
      return sendJSON(res, 404, {
        message: "Không tìm thấy sản phẩm",
      });
    }

    return sendJSON(res, 200, product);
  }

  if (req.method === "GET" && pathname === "/stats") {
    const totalProducts = products.length;

    const totalValue = products.reduce((sum, p) => sum + p.price, 0);

    const averagePrice = totalProducts > 0 ? totalValue / totalProducts : 0;

    return sendJSON(res, 200, {
      totalProducts,
      totalValue,
      averagePrice,
    });
  }

  sendJSON(res, 404, {
    message: "Route không tồn tại",
  });
});

server.listen(3000, () => {
  console.log("Product server running at http://localhost:3000");
});
