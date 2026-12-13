// src/constants/data.js

// 1. Single Source of Truth — Master Cedants List dengan Comp Codes dari Database
export const CEDANTS = [
  // COB FIRE
  { 
    code: 'tripakarta',      
    name: 'PT Asuransi Tri Pakarta',           
    shortName: 'TRIPAKARTA',
    comp_code: 'LT043', 
    alias: 'CED-TRIPAKARTA',   
    defaultCob: 'FIRE',
    prefix_premi: 'premi_tripakarta_fire',
    prefix_claim: 'claim_tripakarta_fire'
  },
  { 
    code: 'aca',             
    name: 'PT Asuransi Central Asia',                 
    shortName: 'ACA',
    comp_code: 'LC011', 
    alias: 'CED-ACA',          
    defaultCob: 'FIRE',
    prefix_premi: 'premi_aca_fire',
    prefix_claim: 'claim_aca_fire'
  },
  { 
    code: 'buanaindependent',
    name: 'PT Asuransi Buana Independent', 
    shortName: 'BUANA INDEPENDENT',
    comp_code: 'LB039', 
    alias: 'CED-BUANA',        
    defaultCob: 'FIRE',
    prefix_premi: 'premi_buanaindependent_fire',
    prefix_claim: 'claim_buanaindependent_fire'
  },
  { 
    code: 'raksa',           
    name: 'PT Asuransi Raksa Pratikara',            
    shortName: 'RAKSA PRATIKARA',
    comp_code: 'LR053', 
    alias: 'CED-RAKSA',        
    defaultCob: 'FIRE',
    prefix_premi: 'premi_raksa_fire',
    prefix_claim: 'claim_raksa_fire'
  },
  { 
    code: 'candiutama',      
    name: 'PT Asuransi Candi Utama',           
    shortName: 'CANDI UTAMA',
    comp_code: 'LC019', 
    alias: 'CED-CANDI-UTAMA',   
    searchAliases: ['CANDI', 'CANDIUTA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_candiutama_fire',
    prefix_claim: 'claim_candiutama_fire'
  },

  { 
    code: 'tokiomarine',     
    name: 'PT Asuransi Tokio Marine Indonesia',             
    shortName: 'TOKIO MARINE',
    comp_code: 'LT031', 
    alias: 'CED-TOKIO-MARINE', 
    defaultCob: 'FIRE',
    prefix_premi: 'premi_tokiomarine_fire',
    prefix_claim: 'claim_tokiomarine_fire'
  },
  {
    code: 'zurich',
    name: 'PT Zurich Asuransi Indonesia Tbk',
    shortName: 'ZURICH',
    comp_code: 'LA149',
    alias: 'CED-ZURICH',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_zurich_fire',
    prefix_claim: 'claim_zurich_fire'
  },
  { 
    code: 'wahanatata',      
    name: 'PT Asuransi Wahana Tata',                        
    shortName: 'WAHANA TATA',
    searchAliases: ['ASWATA'],
    comp_code: 'LW001', 
    alias: 'CED-WAHANA-TATA',  
    defaultCob: 'FIRE',
    prefix_premi: 'premi_wahanatata_fire',
    prefix_claim: 'claim_wahanatata_fire'
  },
  { 
    code: 'astrabuana',      
    name: 'PT Asuransi Astra Buana',                        
    shortName: 'ASTRA BUANA',
    comp_code: 'LA069', 
    alias: 'CED-ASTRA-BUANA',  
    defaultCob: 'FIRE',
    prefix_premi: 'premi_astrabuana_fire',
    prefix_claim: 'claim_astrabuana_fire'
  },
  { 
    code: 'lippo',           
    name: 'PT Lippo General Insurance Tbk',                 
    shortName: 'LIPPO INSURANCE',
    comp_code: 'LL027', 
    alias: 'CED-LIPPO',        
    defaultCob: 'FIRE',
    prefix_premi: 'premi_lippo_fire',
    prefix_claim: 'claim_lippo_fire'
  },
  { 
    code: 'allianz',         
    name: 'PT Asuransi Allianz Utama Indonesia',           
    shortName: 'ALLIANZ UTAMA',
    comp_code: 'LA029', 
    alias: 'CED-ALLIANZ',      
    defaultCob: 'FIRE',
    prefix_premi: 'premi_allianz_fire',
    prefix_claim: 'claim_allianz_fire'
  },
  { 
    code: 'chinains',        
    name: 'PT China Taiping Insurance Indonesia',           
    shortName: 'CHINA TAIPING',
    comp_code: 'LC097', 
    alias: 'CED-CHINA-INS',    
    defaultCob: 'FIRE',
    prefix_premi: 'premi_chinains_fire',
    prefix_claim: 'claim_chinains_fire'
  },
  { 
    code: 'jasindo',         
    name: 'PT Asuransi Jasa Indonesia',           
    shortName: 'JASINDO',
    comp_code: 'LJ005', 
    alias: 'CED-JASINDO',      
    defaultCob: 'FIRE',
    prefix_premi: 'premi_jasindo_fire',
    prefix_claim: 'claim_jasindo_fire'
  },
  { 
    code: 'sompo',           
    name: 'PT Sompo Insurance Indonesia',                   
    shortName: 'SOMPO',
    comp_code: 'LB005', 
    alias: 'CED-SOMPO',        
    defaultCob: 'FIRE',
    prefix_premi: 'premi_sompo_fire',
    prefix_claim: 'claim_sompo_fire'
  },
  { 
    code: 'bintang',         
    name: 'PT Asuransi Bintang Tbk',                        
    shortName: 'BINTANG',
    comp_code: 'LB025', 
    alias: 'CED-BINTANG',      
    defaultCob: 'FIRE',
    prefix_premi: 'premi_bintang_fire',
    prefix_claim: 'claim_bintang_fire'
  },
  { 
    code: 'sinarmas',        
    name: 'PT Asuransi Sinar Mas',                          
    shortName: 'SINAR MAS',
    comp_code: 'LS039', 
    alias: 'CED-SINAR-MAS',    
    defaultCob: 'FIRE',
    prefix_premi: 'premi_sinarmas_fire',
    prefix_claim: 'claim_sinarmas_fire'
  },
  { 
    code: 'jasaraharjaputera',
    name: 'PT Asuransi Jasaraharja Putera',                 
    shortName: 'JASARAHARJA PUTERA',
    comp_code: 'LJ049', 
    alias: 'CED-JASA-RP',      
    defaultCob: 'FIRE',
    prefix_premi: 'premi_jasaraharjaputera_fire',
    prefix_claim: 'claim_jasaraharjaputera_fire'
  },

  { 
    code: 'brins',
    name: 'PT BRI Asuransi Indonesia',
    shortName: 'BRINS',
    comp_code: 'LB033',
    alias: 'CED-BRINS',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_brins_fire',
    prefix_claim: 'claim_brins_fire'
  },
  { 
    code: 'arthagraha',
    name: 'PT Artha Graha General Insurance',
    shortName: 'ARTHA GRAHA',
    comp_code: 'LA089',
    alias: 'CED-ARTHA-GRAHA',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_arthagraha_fire',
    prefix_claim: 'claim_arthagraha_fire'
  },
  { 
    code: 'asei',
    name: 'PT Asuransi Asei Indonesia',
    shortName: 'ASEI',
    comp_code: 'LA053',
    alias: 'CED-ASEI',
    searchAliases: ['JBBODA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_asei_fire',
    prefix_claim: 'claim_asei_fire'
  },
  { 
    code: 'avrist',
    name: 'PT Avrist General Insurance',
    shortName: 'AVRIST',
    comp_code: 'LS005',
    alias: 'CED-AVRIST',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_avrist_fire',
    prefix_claim: 'claim_avrist_fire'
  },
  { 
    code: 'bess',
    name: 'PT Asuransi Sahabat Artha Proteksi',
    shortName: 'BESS',
    comp_code: 'LB073',
    alias: 'CED-BESS',
    searchAliases: ['SAHABAT ARTHA PROTEKSI', 'BESS INSURANCE'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_bess_fire',
    prefix_claim: 'claim_bess_fire'
  },
  { 
    code: 'bhakti',
    name: 'PT Asuransi Bhakti Bhayangkara',
    shortName: 'BHAKTI',
    comp_code: 'LB003',
    alias: 'CED-BHAKTI',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_bhakti_fire',
    prefix_claim: 'claim_bhakti_fire'
  },
  { 
    code: 'binadana',
    name: 'PT Asuransi Bina Dana Arta Tbk',
    shortName: 'BINA DANA',
    comp_code: 'LD015',
    alias: 'CED-BINA-DANA',
    searchAliases: ['ABDA', 'OONA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_binadana_fire',
    prefix_claim: 'claim_binadana_fire'
  },


  { 
    code: 'artarindo',      
    name: 'PT Asuransi Artarindo',           
    shortName: 'ARTARINDO',
    comp_code: 'LA049', 
    alias: 'CED-ARTARINDO',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_artarindo_fire',
    prefix_claim: 'claim_artarindo_fire'
  },
  { 
    code: 'binagriya',      
    name: 'PT Asuransi Binagriya Upakara',           
    shortName: 'BINA GRIYA',
    comp_code: 'LB021', 
    alias: 'CED-BINA-GRIYA',
    searchAliases: ['BINAGRIYA UPAKARA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_binagriya_fire',
    prefix_claim: 'claim_binagriya_fire'
  },
  { 
    code: 'bumida',      
    name: 'PT Asuransi Umum Bumida 1967',           
    shortName: 'BUMIDA',
    comp_code: 'LB041', 
    alias: 'CED-BUMIDA',
    searchAliases: ['BUMIPUTERA MUDA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_bumida_fire',
    prefix_claim: 'claim_bumida_fire'
  },
  { 
    code: 'cakrawala',      
    name: 'PT Asuransi Cakrawala Proteksi Indonesia',           
    shortName: 'CAKRAWALA',
    comp_code: 'LC134', 
    alias: 'CED-CAKRAWALA',
    searchAliases: ['ACPI', 'CAKRAWALA PROTEKSI'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_cakrawala_fire',
    prefix_claim: 'claim_cakrawala_fire'
  },
  { 
    code: 'bcainsurance',      
    name: 'PT BCA Insurance',           
    shortName: 'BCA INSURANCE',
    comp_code: 'LT118', 
    alias: 'CED-CSI',
    searchAliases: ['CSI', 'CENTRAL SEJAHTERA', 'BCAI'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_bcainsurance_fire',
    prefix_claim: 'claim_bcainsurance_fire'
  },
  { 
    code: 'dayin',      
    name: 'PT Asuransi Dayin Mitra Tbk',           
    shortName: 'DAYIN MITRA',
    comp_code: 'LD007', 
    alias: 'CED-DAYIN',
    searchAliases: ['DAYIN MITRA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_dayin_fire',
    prefix_claim: 'claim_dayin_fire'
  },
  { 
    code: 'ekalloyd',      
    name: 'PT Asuransi Eka Lloyd Jaya',           
    shortName: 'EKA LLOYD',
    comp_code: 'LE007', 
    alias: 'CED-EKA-LLOYD',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_ekalloyd_fire',
    prefix_claim: 'claim_ekalloyd_fire'
  },
  { 
    code: 'etiqa',      
    name: 'PT Asuransi Etiqa Internasional Indonesia',           
    shortName: 'ETIQA',
    comp_code: 'LA061', 
    alias: 'CED-ETIQA',
    searchAliases: ['ASOKA MAS'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_etiqa_fire',
    prefix_claim: 'claim_etiqa_fire'
  },
  { 
    code: 'eximbank',      
    name: 'Lembaga Pembiayaan Ekspor Indonesia (Indonesia Eximbank)',           
    shortName: 'EXIMBANK',
    comp_code: 'LE050', 
    alias: 'CED-EXIMBANK',
    searchAliases: ['LPEI'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_eximbank_fire',
    prefix_claim: 'claim_eximbank_fire'
  },
  { 
    code: 'fpg',      
    name: 'PT FPG Insurance Indonesia',           
    shortName: 'FPG INSURANCE',
    comp_code: 'LI023', 
    alias: 'CED-FPG',
    searchAliases: ['INDRAPURA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_fpg_fire',
    prefix_claim: 'claim_fpg_fire'
  },
  { 
    code: 'gegii',      
    name: 'PT Great Eastern General Insurance Indonesia',           
    shortName: 'GREAT EASTERN',
    comp_code: 'LG077', 
    alias: 'CED-GEGII',
    searchAliases: ['GEGI', 'QBE POOL'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_gegii_fire',
    prefix_claim: 'claim_gegii_fire'
  },
  { 
    code: 'hartaaman',      
    name: 'PT Asuransi Harta Aman Pratama Tbk',           
    shortName: 'HARTA AMAN',
    comp_code: 'LH007', 
    alias: 'CED-HARTA-AMAN',
    searchAliases: ['AHAP'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_hartaaman_fire',
    prefix_claim: 'claim_hartaaman_fire'
  },
  { 
    code: 'intraasia',      
    name: 'PT Asuransi Intra Asia',           
    shortName: 'INTRA ASIA',
    comp_code: 'LI065', 
    alias: 'CED-INTRA-ASIA',
    searchAliases: ['MARANNU'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_intraasia_fire',
    prefix_claim: 'claim_intraasia_fire'
  },
  { 
    code: 'jasatania',      
    name: 'PT Asuransi Jasa Tania Tbk',           
    shortName: 'JASA TANIA',
    comp_code: 'LJ009', 
    alias: 'CED-JASA-TANIA',
    searchAliases: ['JASTAN'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_jasatania_fire',
    prefix_claim: 'claim_jasatania_fire'
  },
  { 
    code: 'kbinsurance',      
    name: 'PT KB Insurance Indonesia',           
    shortName: 'KB INSURANCE',
    comp_code: 'LL049', 
    alias: 'CED-KB-INS',
    searchAliases: ['LIG INSURANCE', 'KOOKMIN BEST'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_kbinsurance_fire',
    prefix_claim: 'claim_kbinsurance_fire'
  },
  { 
    code: 'maximus',      
    name: 'PT Asuransi Maximus Graha Persada Tbk',           
    shortName: 'MAXIMUS',
    comp_code: 'LM049', 
    alias: 'CED-MAXIMUS',
    searchAliases: ['KRESNA MITRA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_maximus_fire',
    prefix_claim: 'claim_maximus_fire'
  },
  { 
    code: 'meritz',      
    name: 'PT Meritz Korindo Insurance',           
    shortName: 'MERITZ KORINDO',
    comp_code: 'LH051', 
    alias: 'CED-MERITZ',
    searchAliases: ['HANJIN', 'KORINDO'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_meritz_fire',
    prefix_claim: 'claim_meritz_fire'
  },
  { 
    code: 'mitrapelindung',      
    name: 'PT Asuransi Mitra Pelindung Mustika',           
    shortName: 'MPM INSURANCE',
    comp_code: 'LM129', 
    alias: 'CED-MITRA-PELINDUNG',
    searchAliases: ['MPM'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_mitrapelindung_fire',
    prefix_claim: 'claim_mitrapelindung_fire'
  },
  { 
    code: 'mnc',      
    name: 'PT MNC Asuransi Indonesia',           
    shortName: 'MNC INSURANCE',
    comp_code: 'LJ003', 
    alias: 'CED-MNC',
    searchAliases: ['JAMINDO'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_mnc_fire',
    prefix_claim: 'claim_mnc_fire'
  },
  { 
    code: 'msig',      
    name: 'PT Asuransi MSIG Indonesia',           
    shortName: 'MSIG',
    comp_code: 'LM097', 
    alias: 'CED-MSIG',
    searchAliases: ['MITSUI SUMITOMO'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_msig_fire',
    prefix_claim: 'claim_msig_fire'
  },
  { 
    code: 'plninsurance',      
    name: 'PT Asuransi Perisai Listrik Nasional',           
    shortName: 'PLN INSURANCE',
    comp_code: 'LT077', 
    alias: 'CED-PLN-INSURANCE',
    searchAliases: ['TUGU KRESNA PRATAMA', 'PERISAI LISTRIK'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_plninsurance_fire',
    prefix_claim: 'claim_plninsurance_fire'
  },
  { 
    code: 'rama',      
    name: 'PT Asuransi Rama Satria Wibawa',           
    shortName: 'RAMA',
    comp_code: 'LR001', 
    alias: 'CED-RAMA',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_rama_fire',
    prefix_claim: 'claim_rama_fire'
  },
  { 
    code: 'ramayana',      
    name: 'PT Asuransi Ramayana Tbk',           
    shortName: 'RAMAYANA',
    comp_code: 'LR003', 
    alias: 'CED-RAMAYANA',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_ramayana_fire',
    prefix_claim: 'claim_ramayana_fire'
  },
  { 
    code: 'reliance',      
    name: 'PT Asuransi Reliance Indonesia',           
    shortName: 'RELIANCE',
    comp_code: 'LS003', 
    alias: 'CED-RELIANCE',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_reliance_fire',
    prefix_claim: 'claim_reliance_fire'
  },
  { 
    code: 'samsungtugu',      
    name: 'PT Asuransi Samsung Tugu',           
    shortName: 'SAMSUNG TUGU',
    comp_code: 'LS133', 
    alias: 'CED-SAMSUNG-TUGU',
    defaultCob: 'FIRE',
    prefix_premi: 'premi_samsungtugu_fire',
    prefix_claim: 'claim_samsungtugu_fire'
  },
  { 
    code: 'seainsure',      
    name: 'PT SeaInsure General Insurance Indonesia',           
    shortName: 'SEAINSURE',
    comp_code: 'LI007', 
    alias: 'CED-SEAINSURE',
    searchAliases: ['MEGA PRATAMA', 'MONEEINSURE'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_seainsure_fire',
    prefix_claim: 'claim_seainsure_fire'
  },
  { 
    code: 'simastech',      
    name: 'PT Asuransi Simas Insurtech',           
    shortName: 'SIMAS INSURTECH',
    comp_code: 'LS184', 
    alias: 'CED-SIMASTECH',
    searchAliases: ['SIMASNET'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_simastech_fire',
    prefix_claim: 'claim_simastech_fire'
  },
  { 
    code: 'staco',      
    name: 'PT Asuransi Staco Mandiri',           
    shortName: 'STACO MANDIRI',
    comp_code: 'LS067', 
    alias: 'CED-STACO',
    searchAliases: ['STACO JASAPRATAMA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_staco_fire',
    prefix_claim: 'claim_staco_fire'
  },
  { 
    code: 'sumitoto',      
    name: 'PT Asuransi Sumit Oto',           
    shortName: 'SUMIT OTO',
    comp_code: 'LS181', 
    alias: 'CED-SUMIT-OTO',
    searchAliases: ['SUMMIT OTO'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_sumitoto_fire',
    prefix_claim: 'claim_sumitoto_fire'
  },
  { 
    code: 'tobins',      
    name: 'PT Asuransi Total Bersama',           
    shortName: 'TOB INSURANCE',
    comp_code: 'LT119', 
    alias: 'CED-TOB-INS',
    searchAliases: ['TOB'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_tobins_fire',
    prefix_claim: 'claim_tobins_fire'
  },
  { 
    code: 'tpi',      
    name: 'PT Asuransi Tugu Pratama Indonesia Tbk',           
    shortName: 'TUGU INSURANCE',
    comp_code: 'LT063', 
    alias: 'CED-TPI',
    searchAliases: ['TPI', 'TUGU PRATAMA'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_tpi_fire',
    prefix_claim: 'claim_tpi_fire'
  },
  { 
    code: 'umummega',      
    name: 'PT Asuransi Umum Mega',           
    shortName: 'MEGA INSURANCE',
    comp_code: 'LM125', 
    alias: 'CED-UMUM-MEGA',
    searchAliases: ['MEGA INSURANCE', 'REPUBLIK'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_umummega_fire',
    prefix_claim: 'claim_umummega_fire'
  },
  { 
    code: 'victoria',      
    name: 'PT Victoria Insurance Tbk',           
    shortName: 'VICTORIA',
    comp_code: 'LC057', 
    alias: 'CED-VICTORIA',
    searchAliases: ['CENTRIS'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_victoria_fire',
    prefix_claim: 'claim_victoria_fire'
  },
  { 
    code: 'videi',      
    name: 'PT Asuransi Umum Videi',           
    shortName: 'VIDEI',
    comp_code: 'LF001', 
    alias: 'CED-VIDEI',
    searchAliases: ['FMS'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_videi_fire',
    prefix_claim: 'claim_videi_fire'
  },
  { 
    code: 'wuwungan',      
    name: 'PT Malacca Trust Wuwungan Insurance Tbk',           
    shortName: 'WUWUNGAN',
    comp_code: 'LW015', 
    alias: 'CED-WUWUNGAN',
    searchAliases: ['MALACCA TRUST'],
    defaultCob: 'FIRE',
    prefix_premi: 'premi_wuwungan_fire',
    prefix_claim: 'claim_wuwungan_fire'
  },

  // COB CREDIT
  { 
    code: 'askrida',         
    name: 'PT Asuransi Bangun Askrida',          
    shortName: 'ASKRIDA',
    comp_code: 'LB001', 
    alias: 'CED-ASKRIDA',      
    defaultCob: 'CREDIT',
    prefix_premi: 'premi_askrida_credit',
    prefix_claim: 'claim_askrida_credit'
  },
  { 
    code: 'jamkridajabar',   
    name: 'PT Penjaminan Kredit Daerah Jabar', 
    shortName: 'JAMKRIDA JABAR',
    comp_code: 'LJ073',   
    alias: 'CED-JAMKRIDA-JABAR', 
    defaultCob: 'CREDIT',
    prefix_premi: 'premi_jamkridajabar_credit',
    prefix_claim: 'claim_jamkridajabar_credit'
  },
  { 
    code: 'jakrejabar',      
    name: 'PT Jasa Raharja Cabang Jabar',    
    shortName: 'JAKRE JABAR',
    comp_code: 'LJ007',      
    alias: 'CED-JAKRE-JABAR',  
    defaultCob: 'CREDIT',
    prefix_premi: 'premi_jakrejabar_credit',
    prefix_claim: 'claim_jakrejabar_credit'
  },
  { 
    code: 'askrindo',        
    name: 'PT Asuransi Kredit Indonesia',        
    shortName: 'ASKRINDO',
    comp_code: 'LA059', 
    alias: 'CED-ASKRINDO',     
    defaultCob: 'CREDIT',
    prefix_premi: 'premi_askrindo_credit',
    prefix_claim: 'claim_askrindo_credit'
  },
  { 
    code: 'jamkrindo',       
    name: 'PT Jaminan Kredit Indonesia',        
    shortName: 'JAMKRINDO',
    comp_code: 'LJ068', 
    alias: 'CED-JAMKRINDO',    
    defaultCob: 'CREDIT',
    prefix_premi: 'premi_jamkrindo_credit',
    prefix_claim: 'claim_jamkrindo_credit'
  },
];

/**
 * Mengambil daftar cedant berdasarkan Lini Bisnis (COB: FIRE / CREDIT)
 */
export const getCedantsByCob = (cob = 'FIRE') => {
  const cobUpper = String(cob).toUpperCase();
  return CEDANTS.filter(c => c.defaultCob === cobUpper);
};

/**
 * Mencari data cedant berdasarkan kode unik, comp_code, atau alias
 */
export const findCedant = (codeOrKey) => {
  if (!codeOrKey) return null;
  const clean = String(codeOrKey).toLowerCase().trim();
  if (!clean) return null;
  return CEDANTS.find(c => 
    c.code.toLowerCase() === clean || 
    (c.comp_code && c.comp_code.toLowerCase() === clean) ||
    c.alias.toLowerCase() === clean ||
    c.searchAliases?.some((alias) => alias.toLowerCase() === clean) ||
    c.name.toLowerCase().includes(clean)
  ) || null;
};

export const QUARTER_OPTIONS = [
  // Format Q
  { value: 'Q1', label: 'Q1' },
  { value: 'Q2', label: 'Q2' },
  { value: 'Q3', label: 'Q3' },
  { value: 'Q4', label: 'Q4' },
  // Format TW (Preserve original TW identifier for regional compatibility)
  { value: 'TW1', label: 'TW1' },
  { value: 'TW2', label: 'TW2' },
  { value: 'TW3', label: 'TW3' },
  { value: 'TW4', label: 'TW4' }
];

export const MONTH_OPTIONS = [
  { value: 'JAN', label: '01 - January' },
  { value: 'FEB', label: '02 - February' },
  { value: 'MAR', label: '03 - March' },
  { value: 'APR', label: '04 - April' },
  { value: 'MEI', label: '05 - May' },
  { value: 'JUN', label: '06 - June' },
  { value: 'JUL', label: '07 - July' },
  { value: 'AGT', label: '08 - August' },
  { value: 'SEP', label: '09 - September' },
  { value: 'OKT', label: '10 - October' },
  { value: 'NOV', label: '11 - November' },
  { value: 'DES', label: '12 - December' }
];

export const COB_LIST = [
  { id: 1, code: 'FIRE', label: 'Fire', color: '#E85D3F', faIcon: 'fa-solid fa-fire' },
  { id: 2, code: 'ENGINEERING', label: 'Engineering', color: '#64748B', faIcon: 'fa-solid fa-helmet-safety', searchAliases: ['ENG'] },
  { id: 3, code: 'ONSHORE', label: 'Onshore', color: '#B88746', faIcon: 'fa-solid fa-industry' },
  { id: 4, code: 'OFFSHORE', label: 'Offshore', color: '#0E7490', faIcon: 'fa-solid fa-water' },
  { id: 5, code: 'AVIATION', label: 'Aviation', color: '#6366F1', faIcon: 'fa-solid fa-plane' },
  { id: 6, code: 'HULL', label: 'Hull', color: '#2563EB', faIcon: 'fa-solid fa-ship' },
  { id: 7, code: 'CARGO', label: 'Cargo', color: '#0D9488', faIcon: 'fa-solid fa-boxes-stacked' },
  { id: 8, code: 'SATELLITE', label: 'Satellite', color: '#7C3AED', faIcon: 'fa-solid fa-satellite' },
  { id: 9, code: 'MV', label: 'MV', color: '#16A34A', faIcon: 'fa-solid fa-car', searchAliases: ['MOTOR', 'VEHICLE'] },
  { id: 10, code: 'MONEY_INSURANCE', label: 'Money Insurance', color: '#CA8A04', faIcon: 'fa-solid fa-money-bill-wave', searchAliases: ['MONEY'] },
  { id: 11, code: 'CREDIT', label: 'Credit', color: '#059669', faIcon: 'fa-solid fa-credit-card' },
  { id: 12, code: 'BOND', label: 'Bond', color: '#475569', faIcon: 'fa-solid fa-file-contract' },
  { id: 13, code: 'LIABILITY', label: 'Liability', color: '#9333EA', faIcon: 'fa-solid fa-scale-balanced' },
  { id: 14, code: 'EVENT_CANCEL', label: 'Event Cancel', color: '#DB2777', faIcon: 'fa-solid fa-calendar-xmark' },
  { id: 15, code: 'PA', label: 'PA', color: '#EA580C', faIcon: 'fa-solid fa-person', searchAliases: ['PERSONAL ACCIDENT'] },
  { id: 16, code: 'HEALTH', label: 'Health', color: '#DC2626', faIcon: 'fa-solid fa-heart-pulse' },
  { id: 17, code: 'BOND_SUBROGATION', label: 'Bond Subrogation', color: '#854D0E', faIcon: 'fa-solid fa-file-circle-check', searchAliases: ['SUBROGATION'] },
  { id: 18, code: 'BILLBOARD_GLASS', label: 'Billboard Glass', color: '#0891B2', faIcon: 'fa-solid fa-sign-hanging', searchAliases: ['GLASS'] },
  { id: 19, code: 'MPAR', label: 'mPAR', color: '#4F46E5', faIcon: 'fa-solid fa-building-shield' },
  { id: 20, code: 'HIO_INS', label: 'HIO Ins', color: '#65A30D', faIcon: 'fa-solid fa-house-circle-check', searchAliases: ['HIO'] },
];

/**
 * Normalisasi string COB untuk pencocokan toleran terhadap spasi, underscore, kurung, dan huruf besar/kecil.
 */
export const normalizeCobKey = (val) => {
  if (!val) return '';
  return String(val).toUpperCase().replace(/[\s_\-()]+/g, '');
};

/**
 * Mencari entitas COB dari kode atau label
 */
export const findCob = (codeOrLabel) => {
  if (!codeOrLabel) return null;
  const raw = String(codeOrLabel).trim();
  const key = normalizeCobKey(raw);
  return (
    COB_LIST.find(
      (item) =>
        normalizeCobKey(item.code) === key ||
        normalizeCobKey(item.label) === key ||
        key.startsWith(normalizeCobKey(item.code)) ||
        normalizeCobKey(item.code).startsWith(key) ||
        (item.searchAliases && item.searchAliases.some((alias) => normalizeCobKey(alias) === key))
    ) || null
  );
};

// Rentang Tahun Dinamis mulai dari 2010
const currentYear = new Date().getFullYear() + 1;
export const YEAR_LIST = Array.from(
  { length: currentYear - 2010 + 1 },
  (_, i) => String(currentYear - i)
);

export const NAV_LINKS = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard' },
  { key: 'upload', label: 'Upload Bordero', path: '/upload' },
  { key: 'bordero-fire', label: 'Bordero Fire', path: '/form/form-fire' },
  { key: 'bordero-kredit', label: 'Bordero Kredit', path: '/form/form-kredit' },
  { key: 'master-mapping', label: 'Master Mapping', path: '/master/mapping' },
  { key: 'master-ipr', label: 'IPR Format', path: '/form-ipr' }
];
