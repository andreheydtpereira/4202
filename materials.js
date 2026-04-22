
(function(){
  "use strict";

  const U = () => window.APP.utils;

  function inferCategoria(texto=""){
    const t = U().normalizeTerm(texto);
    if(t.includes("PARAF")) return "Parafuso";
    if(t.includes("ROL")) return "Rolamento";
    if(t.includes("RETENTOR")) return "Retentor";
    if(t.includes("CORREIA")) return "Correia";
    if(t.includes("VALV")) return "Válvula";
    return "Geral";
  }

  function obterClasseMaquina(maquina=""){
    const m = U().normalizeTerm(maquina);
    if(!m) return "";
    if(m.startsWith("LCZ")) return "LCZ";
    if(m.startsWith("LCG")) return "LCG";
    if(m.startsWith("CTB")) return "CTB";
    if(m.startsWith("TTM")) return "TTM";
    if(m.startsWith("MONO")) return "MONO";
    return "";
  }

  function extractTechFromDescription(descricao="", categoria=""){
    const desc = String(descricao || "");
    const d = U().normalizeTerm(desc);
    const out = {
      tipo: "",
      sistema: "",
      modelo: "",
      rosca: "",
      saida: "",
      diametro: "",
      comprimento: "",
      diametroInterno: "",
      diametroExterno: "",
      largura: "",
      espessura: "",
      tensao: ""
    };

    const mRosca = d.match(/\b(M\d+(?:[Xx]\d+)?)\b|\b(\d+\/\d+)\b/);
    if(mRosca) out.rosca = mRosca[1] || mRosca[2] || "";

    const mParaf = d.match(/\bM?(\d+(?:[.,]\d+)?)\s*[Xx]\s*(\d+(?:[.,]\d+)?)\b/);
    if(mParaf){
      out.diametro = mParaf[1].replace(",", ".");
      out.comprimento = mParaf[2].replace(",", ".");
    }

    const mRetentor = d.match(/\b(\d+(?:[.,]\d+)?)\s*[Xx]\s*(\d+(?:[.,]\d+)?)\s*[Xx]\s*(\d+(?:[.,]\d+)?)\b/);
    if(mRetentor){
      out.diametroInterno = mRetentor[1].replace(",", ".");
      out.diametroExterno = mRetentor[2].replace(",", ".");
      out.espessura = mRetentor[3].replace(",", ".");
    }

    const mRol = d.match(/\b(6\d{3,4})\b/);
    if(mRol) out.modelo = mRol[1];

    if(d.includes("ALLEN")) out.tipo = "ALLEN";
    else if(d.includes("SEXTAV")) out.tipo = "SEXTAVADO";
    else if(d.includes("PHILIPS")) out.tipo = "PHILIPS";
    else if(d.includes("FENDA")) out.tipo = "FENDA";

    if(d.includes("HIDRAUL")) out.sistema = "HIDRÁULICO";
    if(d.includes("PNEUM")) out.sistema = "PNEUMÁTICO";

    const tensao = d.match(/\b(\d+)\s*V\b/);
    if(tensao) out.tensao = tensao[1];

    return out;
  }

  function parseMaterialBase(raw){
    return {
      id: raw.id || raw.codigo || raw.nome || Math.random().toString(36).slice(2),
      nome: raw.nome || "",
      codigo: raw.codigo || "",
      descricao: raw.descricao || raw.nome || "",
      categoria: raw.categoria || inferCategoria(`${raw.codigo || ""} ${raw.descricao || raw.nome || ""}`),
      unidade: raw.unidade || "PC"
    };
  }

  function parseMaterialEnhanced(raw){
    const base = parseMaterialBase(raw);
    const tech = extractTechFromDescription(base.descricao, base.categoria);
    const classeList = Array.isArray(raw.classesMaquina) ? raw.classesMaquina : (
      typeof raw.classeMaquina === "string" && raw.classeMaquina.trim() ? [raw.classeMaquina.trim().toUpperCase()] : []
    );
    let codigoNormalizado = base.codigo;
    try{
      codigoNormalizado = U().normalizarCodigoMaterial(base.codigo);
    }catch(e){
      codigoNormalizado = String(base.codigo || "");
    }
    return {
      ...base,
      codigo: codigoNormalizado,
      familiaBusca: String(raw.familiaBusca || U().gerarFamiliaBusca(base.descricao, base.categoria)),
      tecnico: {
        ...tech,
        ...(raw.tecnico || {})
      },
      classesMaquina: classeList
    };
  }

  function getDisplayMaterialCategory(material){
    return String(material.familiaBusca || material.categoria || "Geral");
  }

  function materialJaAdicionado(){
    return -1;
  }

  function materialMatchesTech(material, filtros){
    if(!filtros) return true;
    const t = material.tecnico || {};

    const textoEq = (materialValue, filtroValue) => {
      const f = U().normalizeTerm(filtroValue || "");
      if(!f) return true;
      return U().normalizeTerm(materialValue || "").includes(f);
    };

    const numeroEq = (materialValue, filtroValue) => {
      const f = U().materialNumero(filtroValue);
      if(f === null) return true;
      return U().materialNumero(materialValue) === f;
    };

    if(!textoEq(t.tipo, filtros.tipo)) return false;
    if(!textoEq(t.sistema, filtros.sistema)) return false;
    if(!textoEq(t.modelo, filtros.modelo)) return false;
    if(!textoEq(t.rosca, filtros.rosca)) return false;
    if(!textoEq(t.saida, filtros.saida)) return false;

    if(!numeroEq(t.diametro, filtros.diametro)) return false;
    if(!numeroEq(t.comprimento, filtros.comprimento)) return false;
    if(!numeroEq(t.diametroInterno, filtros.diametroInterno)) return false;
    if(!numeroEq(t.diametroExterno, filtros.diametroExterno)) return false;
    if(!numeroEq(t.largura ?? t.espessura, filtros.largura)) return false;
    if(!numeroEq(t.tensao, filtros.tensao)) return false;

    return true;
  }

  function materialScore(material, busca){
    const termo = U().normalizeTerm(busca || "");
    if(!termo) return 1;
    const texto = U().normalizeTerm(
      `${material.codigo} ${material.descricao} ${material.categoria} ${material.familiaBusca || ""} ${JSON.stringify(material.tecnico || {})}`
    );
    if(texto === termo) return 100;
    if(texto.startsWith(termo)) return 80;
    if(texto.includes(termo)) return 50;
    return 0;
  }

  function getCategoriaDisplayCounts(lista){
    const counts = {};
    lista.forEach(m => {
      const c = getDisplayMaterialCategory(m);
      counts[c] = (counts[c] || 0) + 1;
    });
    return counts;
  }

  window.APP = window.APP || {};
  window.APP.materials = {
    inferCategoria,
    obterClasseMaquina,
    extractTechFromDescription,
    parseMaterialBase,
    parseMaterialEnhanced,
    getDisplayMaterialCategory,
    materialMatchesTech,
    materialScore,
    getCategoriaDisplayCounts,
    materialJaAdicionado
  };

  // legacy globals
  window.inferCategoria = inferCategoria;
  window.obterClasseMaquina = obterClasseMaquina;
  window.extractTechFromDescription = extractTechFromDescription;
  window.parseMaterialBase = parseMaterialBase;
  window.parseMaterialEnhanced = parseMaterialEnhanced;
  window.getDisplayMaterialCategory = getDisplayMaterialCategory;
  window.materialMatchesTech = materialMatchesTech;
  window.materialScore = materialScore;
  window.getCategoriaDisplayCounts = getCategoriaDisplayCounts;
  window.materialJaAdicionado = materialJaAdicionado;
})();
