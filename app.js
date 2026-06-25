document.addEventListener("DOMContentLoaded", () => {
  const API_URL = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=40&page=1&sparkline=false";

  const USD_MXN_RATE = 18;

  const HOLDINGS = {
    bitcoin: 0.045,
    ethereum: 0.72,
    tether: 2500,
    solana: 12.5,
    dogecoin: 3500
  };

  const FALLBACK_COINS = [
    {
      id: "bitcoin",
      name: "Bitcoin",
      symbol: "btc",
      current_price: 67450,
      price_change_percentage_24h: 3.45,
      market_cap: 1320000000000,
      market_cap_rank: 1,
      image: "https://assets.coingecko.com/coins/images/1/large/bitcoin.png"
    },
    {
      id: "ethereum",
      name: "Ethereum",
      symbol: "eth",
      current_price: 3480,
      price_change_percentage_24h: -1.2,
      market_cap: 418000000000,
      market_cap_rank: 2,
      image: "https://assets.coingecko.com/coins/images/279/large/ethereum.png"
    },
    {
      id: "tether",
      name: "Tether",
      symbol: "usdt",
      current_price: 1,
      price_change_percentage_24h: 0.02,
      market_cap: 112000000000,
      market_cap_rank: 3,
      image: "https://assets.coingecko.com/coins/images/325/large/Tether.png"
    },
    {
      id: "binancecoin",
      name: "BNB",
      symbol: "bnb",
      current_price: 585,
      price_change_percentage_24h: 2.1,
      market_cap: 86000000000,
      market_cap_rank: 4,
      image: "https://assets.coingecko.com/coins/images/825/large/binance-coin-logo.png"
    },
    {
      id: "solana",
      name: "Solana",
      symbol: "sol",
      current_price: 148.5,
      price_change_percentage_24h: 5.82,
      market_cap: 68000000000,
      market_cap_rank: 5,
      image: "https://assets.coingecko.com/coins/images/4128/large/solana.png"
    },
    {
      id: "ripple",
      name: "Ripple",
      symbol: "xrp",
      current_price: 0.52,
      price_change_percentage_24h: -0.45,
      market_cap: 28000000000,
      market_cap_rank: 6,
      image: "https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-%281%29.png"
    },
    {
      id: "dogecoin",
      name: "Dogecoin",
      symbol: "doge",
      current_price: 0.14,
      price_change_percentage_24h: 12.4,
      market_cap: 20000000000,
      market_cap_rank: 7,
      image: "https://assets.coingecko.com/coins/images/75/large/dogecoin.png"
    },
    {
      id: "cardano",
      name: "Cardano",
      symbol: "ada",
      current_price: 0.48,
      price_change_percentage_24h: 0.95,
      market_cap: 17000000000,
      market_cap_rank: 8,
      image: "https://assets.coingecko.com/coins/images/975/large/cardano.png"
    }
  ];

  let coins = [];
  let currencyMode = "USD";
  let currentTab = "favorites";
  let activeCoin = null;
  let currentOrderMode = "buy";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  function formatCurrency(value, mode = "USD") {
    let finalValue = Number(value) || 0;

    if (mode === "MXN") {
      finalValue *= USD_MXN_RATE;
    }

    const formatted = new Intl.NumberFormat("es-MX", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(finalValue);

    return "$" + formatted + (mode === "USD" ? " USDT" : " MXN");
  }

  function formatCompact(value) {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 2
    }).format(value || 0);
  }

  function showScreen(screenName) {
    $$(".screen").forEach((screen) => {
      screen.style.display = "none";
      screen.classList.remove("screen-active");
    });

    const targetScreen = document.getElementById(`screen-${screenName}`);

    if (targetScreen) {
      targetScreen.style.display = "block";
      targetScreen.classList.add("screen-active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const btnExchange = $("#btn-exchange");
    const btnWallet = $("#btn-wallet");

    if (btnExchange && btnWallet) {
      btnExchange.classList.toggle("active", screenName === "home");
      btnWallet.classList.toggle("active", screenName === "wallet");
    }

    $$(".bottom-item").forEach((item) => {
      item.classList.toggle("active", item.getAttribute("data-screen") === screenName);
    });

    if (screenName === "wallet") renderWallet();
    if (screenName === "convert") populateConvertSelects();
    if (screenName === "deposit") {
      populateDepositSelects();
      updateDepositAddress();
    }
    if (screenName === "withdraw") updateWithdrawMaxLabel();
  }

  document.body.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-screen]");

    if (!trigger) return;

    const targetName = trigger.getAttribute("data-screen");
    showScreen(targetName);
  });

  async function initMarketData() {
    const subtitle = $("#market-subtitle");

    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("CoinGecko API Limit/Error");
      }

      const data = await response.json();
      coins = Array.isArray(data) && data.length > 0 ? data : FALLBACK_COINS;

      if (subtitle) {
        subtitle.textContent = "Live: Datos actualizados vía CoinGecko API";
      }
    } catch (error) {
      console.warn("Usando datos locales estables:", error.message);
      coins = FALLBACK_COINS;

      if (subtitle) {
        subtitle.textContent = "Modo Offline: Datos de simulación local activos";
      }
    }

    activeCoin = coins.find((coin) => coin.symbol === "btc") || coins[0];

    renderMarketTable();
    updatePortfolioUI();
    updateSpotTerminalUI();
    renderForumPosts();
    renderLesson("basic");
  }

  function filterCoinsByTab() {
    if (!coins.length) return [];

    const internalCoins = [...coins];

    switch (currentTab) {
      case "favorites":
        return internalCoins.slice(0, 4);

      case "hot":
        return internalCoins.slice(2, 7);

      case "new":
        return internalCoins.slice(5, 10);

      case "gainers":
        return internalCoins
          .sort((a, b) => (b.price_change_percentage_24h || 0) - (a.price_change_percentage_24h || 0))
          .slice(0, 6);

      case "futures":
        return internalCoins.filter((coin) =>
          ["btc", "eth", "sol", "ada"].includes(coin.symbol.toLowerCase())
        );

      case "alpha":
        return internalCoins.slice(0, 10);

      default:
        return internalCoins.slice(0, 8);
    }
  }

  function renderMarketTable(searchTerm = "") {
    const tbody = $("#coins-body");

    if (!tbody) return;

    tbody.innerHTML = "";

    let subset = filterCoinsByTab();

    if (searchTerm.trim() !== "") {
      const query = searchTerm.toLowerCase();

      subset = coins.filter((coin) =>
        coin.name.toLowerCase().includes(query) ||
        coin.symbol.toLowerCase().includes(query)
      );
    }

    subset.forEach((coin, index) => {
      const tr = document.createElement("tr");
      const change = coin.price_change_percentage_24h || 0;

      tr.innerHTML = `
        <td>${coin.market_cap_rank || index + 1}</td>
        <td>
          <div class="coin-main">
            <img
              src="${coin.image}"
              alt="${coin.name}"
              width="24"
              onerror="this.src='https://assets.coingecko.com/coins/images/325/large/Tether.png'"
            >
            <div>
              <strong>${coin.name}</strong>
              <span class="coin-symbol">${coin.symbol.toUpperCase()}</span>
            </div>
          </div>
        </td>
        <td class="text-right">
          <strong>${formatCurrency(coin.current_price, "USD")}</strong>
        </td>
        <td class="text-right ${change >= 0 ? "change-positive" : "change-negative"}">
          ${change >= 0 ? "+" : ""}${change.toFixed(2)}%
        </td>
        <td class="text-right small-muted">${formatCompact(coin.market_cap)}</td>
      `;

      tr.addEventListener("click", () => {
        activeCoin = coin;
        updateSpotTerminalUI();

        const terminalSection = $(".terminal-section");

        if (terminalSection) {
          terminalSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });

      tbody.appendChild(tr);
    });
  }

  const searchInput = $("#search-input");

  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      renderMarketTable(event.target.value);
    });
  }

  const marketTabsContainer = $("#market-tabs");

  if (marketTabsContainer) {
    marketTabsContainer.addEventListener("click", (event) => {
      const clickedTab = event.target.closest(".tab");

      if (!clickedTab) return;

      marketTabsContainer.querySelectorAll(".tab").forEach((tab) => {
        tab.classList.remove("active");
      });

      clickedTab.classList.add("active");
      currentTab = clickedTab.getAttribute("data-tab") || "favorites";
      renderMarketTable(searchInput ? searchInput.value : "");
    });
  }

  function updatePortfolioUI() {
    if (!coins.length) return;

    let calculatedTotalUsd = 0;
    let baselineYesterdayUsd = 0;

    Object.entries(HOLDINGS).forEach(([coinId, balance]) => {
      const marketMatch = coins.find((coin) => coin.id === coinId);

      if (!marketMatch) return;

      const currentAssetValue = balance * marketMatch.current_price;
      const changePercent = marketMatch.price_change_percentage_24h || 0;

      calculatedTotalUsd += currentAssetValue;
      baselineYesterdayUsd += currentAssetValue / (1 + changePercent / 100);
    });

    const portfolioValue = $("#portfolio-value");

    if (portfolioValue) {
      portfolioValue.textContent = formatCurrency(calculatedTotalUsd, currencyMode);
    }

    const netProfitUsd = calculatedTotalUsd - baselineYesterdayUsd;
    const netProfitPercent = baselineYesterdayUsd > 0 ? (netProfitUsd / baselineYesterdayUsd) * 100 : 0;

    const pnlValue = $("#pnl-value");
    const pnlPill = $("#pnl-pill");

    if (pnlValue) {
      pnlValue.textContent = `${netProfitPercent >= 0 ? "+" : ""}${netProfitPercent.toFixed(2)}%`;
    }

    if (pnlPill) {
      pnlPill.className = netProfitUsd >= 0 ? "pnl positive" : "pnl negative";
    }

    const currencyPill = $("#currency-pill");

    if (currencyPill) {
      currencyPill.textContent = currencyMode;
    }
  }

  const toggleCurrencyBtn = $("#toggle-currency");

  if (toggleCurrencyBtn) {
    toggleCurrencyBtn.addEventListener("click", () => {
      currencyMode = currencyMode === "USD" ? "MXN" : "USD";
      updatePortfolioUI();
    });
  }

  function updateSpotTerminalUI() {
    if (!activeCoin) return;

    const symbolUpper = activeCoin.symbol.toUpperCase();

    const title = $("#detail-title");
    const coinName = $("#detail-coin-name");
    const livePrice = $("#ticker-live-price");
    const tradeSymbol = $("#trade-token-symbol");
    const availableBalance = $("#trade-available-balance");

    if (title) title.textContent = `${symbolUpper}/USDT`;
    if (coinName) coinName.textContent = `${activeCoin.name} · Feed de Precios Activo`;
    if (livePrice) livePrice.textContent = formatCurrency(activeCoin.current_price, "USD");
    if (tradeSymbol) tradeSymbol.textContent = symbolUpper;

    if (availableBalance) {
      availableBalance.textContent =
        currentOrderMode === "buy"
          ? `${HOLDINGS.tether.toFixed(2)} USDT`
          : `${(HOLDINGS[activeCoin.id] || 0).toFixed(4)} ${symbolUpper}`;
    }

    recalculateTradeTotal();
    generateMockOrderBook();
  }

  function generateMockOrderBook() {
    const asksBody = $("#asks-body");
    const bidsBody = $("#bids-body");
    const midPrice = $("#order-book-mid-price");

    if (!asksBody || !bidsBody || !activeCoin) return;

    asksBody.innerHTML = "";
    bidsBody.innerHTML = "";

    const referencePrice = activeCoin.current_price;

    if (midPrice) {
      midPrice.textContent = referencePrice.toFixed(2);
    }

    for (let i = 5; i >= 1; i--) {
      const askPrice = referencePrice * (1 + i * 0.0008);
      const askQuantity = Math.random() * 1.5 + 0.05;
      const row = document.createElement("div");

      row.className = "order-row";
      row.innerHTML = `
        <span class="change-negative">${askPrice.toFixed(2)}</span>
        <span>${askQuantity.toFixed(4)}</span>
      `;

      asksBody.appendChild(row);
    }

    for (let i = 1; i <= 5; i++) {
      const bidPrice = referencePrice * (1 - i * 0.0006);
      const bidQuantity = Math.random() * 2 + 0.05;
      const row = document.createElement("div");

      row.className = "order-row";
      row.innerHTML = `
        <span class="change-positive">${bidPrice.toFixed(2)}</span>
        <span>${bidQuantity.toFixed(4)}</span>
      `;

      bidsBody.appendChild(row);
    }
  }

  function recalculateTradeTotal() {
    if (!activeCoin) return;

    const amountInput = $("#trade-amount-input");
    const totalUsd = $("#trade-total-usd");

    if (!amountInput || !totalUsd) return;

    const amount = parseFloat(amountInput.value || "0");
    totalUsd.value = (amount * activeCoin.current_price).toFixed(2);
  }

  const tradeAmountInput = $("#trade-amount-input");

  if (tradeAmountInput) {
    tradeAmountInput.addEventListener("input", recalculateTradeTotal);
  }

  document.body.addEventListener("click", (event) => {
    const orderButton = event.target.closest("[data-order-mode]");

    if (!orderButton) return;

    document.querySelectorAll("[data-order-mode]").forEach((button) => {
      button.classList.remove("active");
    });

    orderButton.classList.add("active");
    currentOrderMode = orderButton.getAttribute("data-order-mode").toLowerCase();

    const submitButton = $("#btn-execute-order");

    if (submitButton) {
      if (currentOrderMode === "buy") {
        submitButton.textContent = "Ejecutar Compra Mercado";
        submitButton.className = "btn-buy full";
      } else {
        submitButton.textContent = "Ejecutar Venta Mercado";
        submitButton.className = "btn-sell full";
      }
    }

    updateSpotTerminalUI();
  });

  const executeOrderButton = $("#btn-execute-order");

  if (executeOrderButton) {
    executeOrderButton.addEventListener("click", () => {
      if (!activeCoin) return;

      const amountInput = $("#trade-amount-input");
      const amount = parseFloat(amountInput?.value || "0");

      if (!amount || amount <= 0) {
        alert("Por favor ingrese una cantidad válida mayor a cero.");
        return;
      }

      const price = activeCoin.current_price;
      const totalCost = amount * price;

      if (currentOrderMode === "buy") {
        if (HOLDINGS.tether < totalCost) {
          alert("Fondos insuficientes en USDT para realizar esta compra.");
          return;
        }

        HOLDINGS.tether -= totalCost;
        HOLDINGS[activeCoin.id] = (HOLDINGS[activeCoin.id] || 0) + amount;
      } else {
        if ((HOLDINGS[activeCoin.id] || 0) < amount) {
          alert(`Fondos insuficientes de ${activeCoin.symbol.toUpperCase()} para realizar la venta.`);
          return;
        }

        HOLDINGS[activeCoin.id] -= amount;
        HOLDINGS.tether += totalCost;
      }

      alert(
        `Orden de Mercado simulada con éxito.\nTipo: ${currentOrderMode.toUpperCase()}\nInstrumento: ${activeCoin.symbol.toUpperCase()}/USDT\nCantidad: ${amount}\nTotal: ${totalCost.toFixed(2)} USDT`
      );

      if (amountInput) amountInput.value = "";

      updatePortfolioUI();
      updateSpotTerminalUI();
      renderWallet();
    });
  }

  function renderWallet() {
    const tbody = $("#wallet-body");
    const totalWallet = $("#wallet-total");

    if (!tbody || !coins.length) return;

    tbody.innerHTML = "";

    let totalWalletUsd = 0;

    Object.entries(HOLDINGS).forEach(([coinId, quantity]) => {
      const crypto = coins.find((coin) => coin.id === coinId);

      if (!crypto) return;

      const fiatValue = quantity * crypto.current_price;
      const change = crypto.price_change_percentage_24h || 0;

      totalWalletUsd += fiatValue;

      const row = document.createElement("tr");

      row.innerHTML = `
        <td>
          <div class="coin-main">
            <img src="${crypto.image}" alt="${crypto.name}" width="20">
            <div>
              <strong>${crypto.name}</strong>
              <span class="coin-symbol">${crypto.symbol.toUpperCase()}</span>
            </div>
          </div>
        </td>
        <td class="text-right">
          <strong>${quantity % 1 === 0 ? quantity : quantity.toFixed(4)}</strong>
        </td>
        <td class="text-right small-muted">$0.00</td>
        <td class="text-right">
          <div>${formatCurrency(fiatValue, "USD")}</div>
          <div class="${change >= 0 ? "change-positive" : "change-negative"}" style="font-size:11px;">
            ${change >= 0 ? "+" : ""}${change.toFixed(2)}%
          </div>
        </td>
      `;

      tbody.appendChild(row);
    });

    if (totalWallet) {
      totalWallet.textContent = formatCurrency(totalWalletUsd, "USD");
    }
  }

  function populateConvertSelects() {
    const fromSelect = $("#convert-from");
    const toSelect = $("#convert-to");

    if (!fromSelect || !toSelect || !coins.length) return;

    const previousFrom = fromSelect.value;
    const previousTo = toSelect.value;

    fromSelect.innerHTML = "";
    toSelect.innerHTML = "";

    coins.forEach((crypto) => {
      if (HOLDINGS[crypto.id] !== undefined || crypto.id === "tether") {
        const optionFrom = document.createElement("option");

        optionFrom.value = crypto.id;
        optionFrom.textContent = `${crypto.name} (${crypto.symbol.toUpperCase()})`;

        fromSelect.appendChild(optionFrom);
      }

      const optionTo = document.createElement("option");

      optionTo.value = crypto.id;
      optionTo.textContent = `${crypto.name} (${crypto.symbol.toUpperCase()})`;

      toSelect.appendChild(optionTo);
    });

    fromSelect.value = previousFrom || "bitcoin";
    toSelect.value = previousTo || "tether";

    updateConvertLabels();
  }

  function updateConvertLabels() {
    const fromId = $("#convert-from")?.value;
    const toId = $("#convert-to")?.value;
    const availableLabel = $("#convert-avail-from");
    const rateLabel = $("#convert-rate");
    const receiveLabel = $("#convert-receive");
    const amountInput = $("#convert-amount");

    const fromCoin = coins.find((coin) => coin.id === fromId);
    const toCoin = coins.find((coin) => coin.id === toId);

    if (availableLabel && fromId) {
      availableLabel.textContent = `Disponible: ${(HOLDINGS[fromId] || 0).toFixed(4)} ${fromCoin?.symbol.toUpperCase() || ""}`;
    }

    if (rateLabel && fromCoin && toCoin) {
      const rate = fromCoin.current_price / toCoin.current_price;
      rateLabel.textContent = `1 ${fromCoin.symbol.toUpperCase()} = ${rate.toFixed(6)} ${toCoin.symbol.toUpperCase()}`;
    }

    if (receiveLabel && fromCoin && toCoin && amountInput) {
      const amount = parseFloat(amountInput.value || "0");
      const receive = (amount * fromCoin.current_price) / toCoin.current_price;
      receiveLabel.textContent = `${receive.toFixed(6)} ${toCoin.symbol.toUpperCase()}`;
    }
  }

  $("#convert-from")?.addEventListener("change", updateConvertLabels);
  $("#convert-to")?.addEventListener("change", updateConvertLabels);
  $("#convert-amount")?.addEventListener("input", updateConvertLabels);

  const convertButton = $("#btn-convert");

  if (convertButton) {
    convertButton.addEventListener("click", () => {
      const fromId = $("#convert-from")?.value;
      const toId = $("#convert-to")?.value;
      const amountInput = $("#convert-amount");
      const amount = parseFloat(amountInput?.value || "0");

      if (!fromId || !toId || amount <= 0 || Number.isNaN(amount)) {
        alert("Ingrese un monto de conversión válido.");
        return;
      }

      if (fromId === toId) {
        alert("Los activos de origen y destino deben ser diferentes.");
        return;
      }

      if ((HOLDINGS[fromId] || 0) < amount) {
        alert("Saldo insuficiente para completar este intercambio.");
        return;
      }

      const fromCoin = coins.find((coin) => coin.id === fromId);
      const toCoin = coins.find((coin) => coin.id === toId);

      if (!fromCoin || !toCoin) return;

      const valueUsd = amount * fromCoin.current_price;
      const targetAmount = valueUsd / toCoin.current_price;

      HOLDINGS[fromId] -= amount;
      HOLDINGS[toId] = (HOLDINGS[toId] || 0) + targetAmount;

      alert(
        `Conversión OTC Exitosa:\nHas entregado: ${amount} ${fromCoin.symbol.toUpperCase()}\nHas recibido: ${targetAmount.toFixed(6)} ${toCoin.symbol.toUpperCase()}`
      );

      if (amountInput) amountInput.value = "";

      updatePortfolioUI();
      updateConvertLabels();
      renderWallet();
    });
  }

  const MOCK_ADDRESSES = {
    bitcoin: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
    ethereum: "0x71C7656EC7ab88b098defB751B7401B5f6d1476B",
    tether: "TX9r9neZ6UnveKzzH7tZ4AdfU1A6X2RtwF",
    solana: "HN7cABw4N3g7A7Yck37D1vM4wE9c2E4wF"
  };

  function populateDepositSelects() {
    const depositSelect = $("#deposit-token-select");

    if (!depositSelect || depositSelect.children.length > 0) return;

    Object.keys(MOCK_ADDRESSES).forEach((key) => {
      const option = document.createElement("option");

      option.value = key;
      option.textContent = key.toUpperCase();

      depositSelect.appendChild(option);
    });
  }

  function updateDepositAddress() {
    const depositSelect = $("#deposit-token-select");
    const addressBox = $("#deposit-address-input");

    if (!addressBox) return;

    const token = depositSelect?.value || "bitcoin";
    addressBox.value = MOCK_ADDRESSES[token] || MOCK_ADDRESSES.bitcoin;
  }

  $("#deposit-token-select")?.addEventListener("change", updateDepositAddress);

  $("#btn-copy-address")?.addEventListener("click", () => {
    const address = $("#deposit-address-input")?.value || "";

    navigator.clipboard
      .writeText(address)
      .then(() => {
        alert("Dirección criptográfica copiada al portapapeles.");
      })
      .catch(() => {
        alert("No se pudo copiar automáticamente. Copia la dirección manualmente.");
      });
  });

  $("#btn-faucet")?.addEventListener("click", () => {
    HOLDINGS.tether += 500;

    updatePortfolioUI();
    renderWallet();

    alert("¡Fondos de prueba asignados! Se han añadido +500.00 USDT a tu balance.");
  });

  function updateWithdrawMaxLabel() {
    const maxLabel = $("#withdraw-max-label");

    if (maxLabel) {
      maxLabel.textContent = `Monto máximo convertible disponible: ${HOLDINGS.tether.toFixed(2)} USDT`;
    }
  }

  $("#btn-withdraw")?.addEventListener("click", () => {
    const bank = $("#withdraw-bank")?.value || "Banco";
    const clabe = $("#withdraw-clabe")?.value.trim() || "";
    const amountMxnInput = $("#withdraw-amount-mxn");
    const amountMxn = parseFloat(amountMxnInput?.value || "0");
    const alertBox = $("#withdraw-alert");

    if (clabe.length !== 18) {
      alert("La CLABE debe tener 18 dígitos.");
      return;
    }

    if (amountMxn <= 0 || Number.isNaN(amountMxn)) {
      alert("Ingresa un monto válido en MXN.");
      return;
    }

    const requiredUsdt = amountMxn / USD_MXN_RATE;

    if (requiredUsdt > HOLDINGS.tether) {
      alert("Saldo insuficiente en USDT para realizar este retiro.");
      return;
    }

    HOLDINGS.tether -= requiredUsdt;

    if (alertBox) {
      alertBox.className = "alert-box success";
      alertBox.textContent = `Retiro SPEI simulado enviado a ${bank} por $${amountMxn.toFixed(2)} MXN.`;
      alertBox.classList.remove("hidden");
    }

    if (amountMxnInput) amountMxnInput.value = "";

    updateWithdrawMaxLabel();
    updatePortfolioUI();
    renderWallet();
  });

  document.body.addEventListener("click", (event) => {
    const earnButton = event.target.closest("[data-earn-id]");

    if (!earnButton) return;

    const coinId = earnButton.getAttribute("data-earn-id");
    const input =
      coinId === "tether"
        ? $("#earn-amount-usdt")
        : coinId === "bitcoin"
          ? $("#earn-amount-btc")
          : null;

    const amount = parseFloat(input?.value || "0");
    const alertBox = $("#earn-alert");

    if (amount <= 0 || Number.isNaN(amount)) {
      alert("Ingresa un monto válido.");
      return;
    }

    if ((HOLDINGS[coinId] || 0) < amount) {
      alert("Saldo insuficiente para suscribir fondos.");
      return;
    }

    HOLDINGS[coinId] -= amount;

    if (alertBox) {
      alertBox.className = "alert-box success";
      alertBox.textContent = `Fondos suscritos correctamente: ${amount} ${coinId.toUpperCase()} en CryptoMX Earn.`;
      alertBox.classList.remove("hidden");
    }

    if (input) input.value = "";

    updatePortfolioUI();
    renderWallet();
  });

  $("#card-holder-input")?.addEventListener("input", (event) => {
    const preview = $("#preview-card-holder");

    if (preview) {
      preview.textContent =
        event.target.value.trim() !== ""
          ? event.target.value.toUpperCase()
          : "TU NOMBRE AQUÍ";
    }
  });

  $("#btn-card-submit")?.addEventListener("click", () => {
    const holder = $("#card-holder-input")?.value.trim() || "";
    const curp = $("#card-curp")?.value.trim() || "";
    const alertCard = $("#card-alert");

    if (!holder) {
      alert("Ingresa tu nombre completo.");
      return;
    }

    if (curp.length !== 18) {
      alert("Tu CURP debe medir 18 caracteres.");
      return;
    }

    if (alertCard) {
      alertCard.className = "alert-box success";
      alertCard.textContent =
        "¡Solicitud aprobada! Tu tarjeta física CryptoMX Visa está en camino a tu domicilio sin costos de apertura.";
      alertCard.classList.remove("hidden");
    }
  });

  const DEMO_POSTS = [
    {
      user: "CryptoWhale_99",
      time: "Hace 15 min",
      text: "Acumulando fuertemente el soporte de los 67k en BTC. La estructura del order book institucional luce limpia y con alta demanda."
    },
    {
      user: "Mariana_Trader",
      time: "Hace 1 hora",
      text: "¿Alguien operando el breakout de SOL? Ha roto la resistencia de los 145 USDT con volumen e interés abierto en máximos."
    }
  ];

  function renderForumPosts() {
    const list = $("#forum-list");

    if (!list) return;

    list.innerHTML = "";

    DEMO_POSTS.forEach((post) => {
      const element = document.createElement("div");

      element.className = "forum-post";
      element.innerHTML = `
        <div class="forum-meta">
          <strong>@${post.user}</strong>
          <span class="small-muted" style="margin-left:8px;">${post.time}</span>
        </div>
        <p style="font-size:13px; margin-top:4px;">${post.text}</p>
      `;

      list.appendChild(element);
    });
  }

  $("#forum-post-btn")?.addEventListener("click", () => {
    const textarea = $("#forum-input");
    const text = textarea?.value.trim() || "";

    if (!text) {
      alert("Escribe algo antes de publicar.");
      return;
    }

    DEMO_POSTS.unshift({
      user: "MiUsuario_Pro",
      time: "Ahora mismo",
      text
    });

    if (textarea) textarea.value = "";

    renderForumPosts();
  });

  const LESSONS = {
    basic: {
      title: "Módulo 1: Fundamentos de Criptoactivos",
      body:
        "Aprende los pilares fundamentales de la tecnología Blockchain, la criptografía asimétrica y cómo se estructuran los bloques y el consenso Proof of Work y Proof of Stake."
    },
    inter: {
      title: "Módulo 2: Mecánica de Order Books y Terminales",
      body:
        "Domina el funcionamiento de la liquidez centralizada: bids, asks, spreads de mercado, órdenes límite, órdenes de mercado y profundidad."
    },
    adv: {
      title: "Módulo 3: Gestión de Riesgo",
      body:
        "Aprende a calcular exposición, drawdown, diversificación, tamaño de posición y disciplina emocional en entornos de alta volatilidad."
    }
  };

  function renderLesson(lessonId = "basic") {
    const lessonBody = $("#skool-lesson-body");
    const lesson = LESSONS[lessonId];

    if (!lessonBody || !lesson) return;

    lessonBody.innerHTML = `
      <h3 style="color:var(--accent); margin-bottom:10px;">${lesson.title}</h3>
      <p style="color:var(--muted); font-size:14px; line-height:1.7;">${lesson.body}</p>
      <button class="btn-primary btn-small" type="button" style="margin-top:16px;">
        Marcar como completado
      </button>
    `;
  }

  document.body.addEventListener("click", (event) => {
    const lessonButton = event.target.closest(".skool-module-btn");

    if (!lessonButton) return;

    document.querySelectorAll(".skool-module-btn").forEach((button) => {
      button.classList.remove("active");
    });

    lessonButton.classList.add("active");
    renderLesson(lessonButton.getAttribute("data-lesson") || "basic");
  });

  function applyTheme(theme) {
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem("cryptomx-theme", theme);

    const themeIcon = $("#theme-icon");

    if (themeIcon) {
      themeIcon.className = theme === "dark" ? "fa-solid fa-moon" : "fa-solid fa-sun";
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');

    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#020617" : "#f1f5f9");
    }

    const tvIframe = $("#tv-iframe");

    if (tvIframe && tvIframe.src) {
      const nextTheme = theme === "dark" ? "dark" : "light";

      if (tvIframe.src.includes("theme=dark")) {
        tvIframe.src = tvIframe.src.replace("theme=dark", `theme=${nextTheme}`);
      } else if (tvIframe.src.includes("theme=light")) {
        tvIframe.src = tvIframe.src.replace("theme=light", `theme=${nextTheme}`);
      }
    }
  }

  const savedTheme = localStorage.getItem("cryptomx-theme") || document.body.getAttribute("data-theme") || "dark";
  applyTheme(savedTheme);

  $("#theme-toggle")?.addEventListener("click", (event) => {
    event.stopPropagation();

    const currentTheme = document.body.getAttribute("data-theme") || "dark";
    applyTheme(currentTheme === "dark" ? "light" : "dark");
  });

  const notificationsButton = $("#btn-notifications");
  const notificationsPanel = $("#notifications-panel");
  const notificationsClear = $("#notifications-clear");
  const notificationCount = $("#notif-count");

  function closeNotifications() {
    if (!notificationsPanel) return;

    notificationsPanel.classList.remove("open");
    notificationsPanel.setAttribute("aria-hidden", "true");
  }

  if (notificationsButton && notificationsPanel) {
    notificationsButton.addEventListener("click", (event) => {
      event.stopPropagation();

      const isOpen = notificationsPanel.classList.toggle("open");
      notificationsPanel.setAttribute("aria-hidden", String(!isOpen));
    });
  }

  if (notificationsPanel) {
    notificationsPanel.addEventListener("click", (event) => {
      event.stopPropagation();
    });
  }

  if (notificationsClear) {
    notificationsClear.addEventListener("click", () => {
      if (notificationCount) {
        notificationCount.textContent = "0";
        notificationCount.classList.add("empty");
      }

      document.querySelectorAll(".notification-item").forEach((item) => {
        item.style.opacity = "0.55";
      });
    });
  }

  document.addEventListener("click", closeNotifications);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeNotifications();
    }
  });

  const chatbotPanel = $("#chatbot-panel");

  $("#btn-chatbot")?.addEventListener("click", (event) => {
    event.stopPropagation();

    if (!chatbotPanel) return;

    const isOpen = chatbotPanel.style.display === "flex";

    chatbotPanel.style.display = isOpen ? "none" : "flex";
    chatbotPanel.setAttribute("aria-hidden", String(isOpen));
  });

  $("#close-chatbot")?.addEventListener("click", () => {
    if (!chatbotPanel) return;

    chatbotPanel.style.display = "none";
    chatbotPanel.setAttribute("aria-hidden", "true");
  });

  function appendChatMessage(text, sender = "bot") {
    const body = $("#chatbot-body");

    if (!body) return;

    const message = document.createElement("div");

    message.className = `chat-message ${sender}`;
    message.style.margin = "8px 0";
    message.style.padding = "8px 10px";
    message.style.borderRadius = "10px";
    message.style.fontSize = "13px";

    if (sender === "user") {
      message.style.marginLeft = "auto";
      message.style.background = "rgba(37, 99, 235, 0.28)";
      message.style.textAlign = "right";
    } else {
      message.style.background = "rgba(15, 23, 42, 0.85)";
      message.style.borderLeft = "3px solid #38bdf8";
    }

    message.innerHTML = `
      <strong>${sender === "user" ? "Tú" : "Soporte"}:</strong>
      <p style="margin:3px 0 0;">${text}</p>
    `;

    body.appendChild(message);
    body.scrollTop = body.scrollHeight;
  }

  appendChatMessage(
    "Hola. Bienvenido al Sandbox educativo de CryptoMX. ¿En qué puedo ayudarte?",
    "bot"
  );

  function sendChatMessage() {
    const input = $("#chat-input");
    const text = input?.value.trim() || "";

    if (!text) return;

    appendChatMessage(text, "user");
    input.value = "";

    setTimeout(() => {
      appendChatMessage(
        "Gracias por tu mensaje. Este soporte es simulado y está diseñado para orientar al usuario dentro de CryptoMX.",
        "bot"
      );
    }, 600);
  }

  $("#chat-send")?.addEventListener("click", sendChatMessage);

  $("#chat-input")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      sendChatMessage();
    }
  });

  document.querySelectorAll(".faq-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const faq = button.getAttribute("data-faq");

      appendChatMessage(button.textContent, "user");

      setTimeout(() => {
        if (faq === "tarjeta") {
          appendChatMessage(
            "La tarjeta CryptoMX es una simulación educativa. Puedes llenar el formulario para ver el flujo de emisión.",
            "bot"
          );
        }

        if (faq === "retiro") {
          appendChatMessage(
            "Los retiros convierten USDT simulado a MXN con una tasa fija de $18.00.",
            "bot"
          );
        }

        if (faq === "earn") {
          appendChatMessage(
            "Earn permite simular rendimientos pasivos para entender APR y suscripción de fondos.",
            "bot"
          );
        }
      }, 500);
    });
  });

  const loginModal = $("#login-modal");
  const twoFactorModal = $("#twofa-modal");

  $("#btn-login-open")?.addEventListener("click", () => {
    if (loginModal) loginModal.style.display = "flex";
  });

  $("#login-close")?.addEventListener("click", () => {
    if (loginModal) loginModal.style.display = "none";
  });

  $("#login-form")?.addEventListener("submit", (event) => {
    event.preventDefault();

    if (loginModal) loginModal.style.display = "none";
    if (twoFactorModal) twoFactorModal.style.display = "flex";
  });

  $("#twofa-close")?.addEventListener("click", () => {
    if (twoFactorModal) twoFactorModal.style.display = "none";
  });

  $("#twofa-confirm")?.addEventListener("click", () => {
    const code = $("#twofa-code")?.value.trim() || "";

    if (code.length !== 6) {
      alert("Ingresa un código de 6 dígitos.");
      return;
    }

    if (twoFactorModal) twoFactorModal.style.display = "none";

    alert("Sesión simulada iniciada correctamente.");
  });

  populateDepositSelects();
  updateDepositAddress();
  updateWithdrawMaxLabel();
  initMarketData();
});