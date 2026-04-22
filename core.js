
(function(){
  "use strict";

  window.APP = window.APP || {
    state: {},
    services: {},
    ui: {},
    modules: {},
    initQueue: [],
    ready: false
  };

  window.safeExecute = window.safeExecute || function(nome, fn){
    try{
      return fn();
    }catch(e){
      console.error("Erro em:", nome, e);
      window.APP.lastError = { nome, message: String(e && e.message || e) };
      return null;
    }
  };

  window.registerInit = function(nome, fn){
    window.APP.initQueue.push({ nome, fn });
  };

  window.runAppInit = function(){
    window.APP.initQueue.forEach(item => {
      window.safeExecute(item.nome, item.fn);
    });
    window.APP.ready = true;
  };

  window.showGlobalError = function(msg){
    const box = document.getElementById("erro-app");
    if(box){
      box.style.display = "block";
      box.textContent = msg || "Erro ao carregar sistema.";
    }
  };

  window.addEventListener("error", function(e){
    console.error("Erro global:", e.error || e.message);
    window.showGlobalError("Erro ao carregar parte do sistema. Recarregue a página.");
  });
})();
