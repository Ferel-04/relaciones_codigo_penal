const RELACIONES_DB = {
  "delitos": [
    {
      "id": "homicidio_simple",
      "nombre": "Homicidio Simple",
      "fundamentos": {
        "principal": ["CP_MICH_276", "CP_MICH_277"],
        "agravantes": [],
        "procedimiento": ["CNPP_131", "CNPP_211"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    },
    {
      "id": "homicidio_calificado",
      "nombre": "Homicidio Calificado",
      "fundamentos": {
        "principal": ["CP_MICH_276", "CP_MICH_277"],
        "agravantes": ["CP_MICH_278"],
        "procedimiento": ["CNPP_131", "CNPP_211"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    },
    {
      "id": "robo_simple",
      "nombre": "Robo Simple",
      "fundamentos": {
        "principal": ["CP_MICH_299"],
        "agravantes": [],
        "procedimiento": ["CNPP_131", "CNPP_211"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    },
    {
      "id": "robo_violencia",
      "nombre": "Robo con Violencia",
      "fundamentos": {
        "principal": ["CP_MICH_299"],
        "agravantes": ["CP_MICH_303"],
        "procedimiento": ["CNPP_131", "CNPP_211"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    },
    {
      "id": "violacion",
      "nombre": "Violación",
      "fundamentos": {
        "principal": ["CP_MICH_180"],
        "agravantes": [],
        "procedimiento": ["CNPP_131", "CNPP_211", "CNPP_154"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    }
  ]
};
