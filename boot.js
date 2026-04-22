
(function(){
  "use strict";

  function initDataFallback(){
    window.materiais = window.materiais || [
      { id:"1", codigo:"910000001", descricao:"Parafuso M8x40 sextavado", categoria:"Parafuso", unidade:"PC", classeMaquina:"LCZ" },
      { id:"2", codigo:"910000002", descricao:"Parafuso M8x30 allen", categoria:"Parafuso", unidade:"PC", classeMaquina:"LCZ" },
      { id:"3", codigo:"910000003", descricao:"Rolamento 6205", categoria:"Rolamento", unidade:"PC", classeMaquina:"CTB" },
      { id:"4", codigo:"910000004", descricao:"Retentor 35x52x7", categoria:"Retentor", unidade:"PC", classeMaquina:"MONO" },
      { id:"5", codigo:"910000005", descricao:"Válvula direcional D1SE30BNJW Parker", categoria:"Válvula", unidade:"PC", classeMaquina:"LCZ" }
    ];
  }

  function ensureLoginFallback(){
    if(typeof window.loginInterno !== "function"){
      window.loginInterno = function(){
        console.warn("loginInterno não encontrado. Fallback ativado.");
      };
    }
  }

  function bindAutoStart(){
    document.addEventListener("DOMContentLoaded", () => {
      window.safeExecute("fallback de dados", initDataFallback);
      window.safeExecute("fallback de login", ensureLoginFallback);
      window.safeExecute("login", () => window.loginInterno());
      window.safeExecute("render inicial materiais", () => {
        if(document.getElementById("cardCentral")){
          window.renderMateriais();
        }
      });
      window.safeExecute("bind de navegação", () => window.APP.ui.bindNavFallback());
      window.runAppInit();
    });
  }

  bindAutoStart();
})();
