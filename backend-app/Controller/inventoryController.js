const e = require("express");
const jwt = require("jsonwebtoken");
const JWT_KEY = process.env.JWT_KEY

let obat = [
    {
        id: 1,
        name: "Paracetamol",
        description: "Pain reliever and a fever reducer",
        stock_smallest_unit: 150,
        stock_smallest_unit_detail: [
            {
                quantity: 100,
                expired_date: "2026-12-31"
            },
            {
                quantity: 50,
                expired_date: "2026-01-30"
            }
        ],
        smallest_unit: 2,
        satuan: [2,3,4],
        Conversion_value_to_smallest: [
            {
                satuan: 4,
                conversion: 100
            },
            {
                satuan: 3,
                conversion: 10
            }
        ],
        mass_per_pcs_inGram: 500,
        price: 5000,
        apotek: 1,
        deletedAt: null
    },
    {
        id: 2,
        name: "Amoxicillin",
        description: "Antibiotic used to treat bacterial infections",
        stock_smallest_unit: 150,
        satuan: [2,3,4],
        stock_smallest_unit_detail: [
            {
                quantity: 100,
                expired_date: "2026-12-31"
            },
            {
                quantity: 50,
                expired_date: "2026-01-30"
            }
        ],
        smallest_unit: 3,
        Conversion_value_to_smallest: [
            {
                satuan: 4,
                conversion: 100
            }
        ],
        mass_per_pcs_inGram: 100,
        price: 15000,
        apotek: 1,
        deletedAt: null
    },
    {
        id: 3,
        name: "Loratadine",
        description: "Antihistamine used to treat allergies",
        stock_smallest_unit: 150,
        satuan: [2,3,4],
        stock_smallest_unit_detail: [
            {
                quantity: 100,
                expired_date: "2026-12-31"
            },
            {
                quantity: 50,
                expired_date: "2026-01-30"
            }
        ],
        smallest_unit: 2,
        Conversion_value_to_smallest: [
            {
                satuan: 4,
                conversion: 100
            },
            {
                satuan: 3,
                conversion: 10
            }
        ],
        mass_per_pcs_inGram: 200,
        price: 8000,
        apotek: 1,
        deletedAt: null
    },
    {   
        id: 4,
        name: "Ibuprofen",
        description: "Nonsteroidal anti-inflammatory drug (NSAID)",
        stock_smallest_unit: 150,
        satuan: [3,4],
        stock_smallest_unit_detail:[
            {
                quantity: 100,
                expired_date: "2026-12-31"
            },
            {
                quantity: 50,
                expired_date: "2026-01-30"
            }
        ],
        smallest_unit: 3,
        Conversion_value_to_smallest: [
            {
                satuan: 4,
                conversion: 10
            }
        ],
        mass_per_pcs_inGram: 500,
        price: 12000,
        apotek: 1,
        deletedAt: null
    },
    {
        id: 5,
        name: "Cetirizine",
        description: "Antihistamine for allergy relief",
        stock_smallest_unit: 150,
        satuan: [1],
        stock_smallest_unit_detail:[
            {
                quantity: 100,
                expired_date: "2026-12-31"
            },
            {
                quantity: 50,
                expired_date: "2026-01-30"
            }
        ],
        smallest_unit: 1,
        Conversion_value_to_smallest: {},
        mass_per_pcs_inGram: 10,
        price: 9000,
        apotek: 1,
        deletedAt: null
    }
]

let satuan = [
    {
        id: 1,
        name: "Bottle",
    },
    {
        id: 2,
        name: "Pcs",
    },
    {
        id: 3,
        name: "Strip",
    },
    {
        id: 4,
        name: "Box",
    },
]

function getMedicines(req, res){
    let { token, apotek } = req.query;
    let obats = [];
    for (let i = 0; i < obat.length; i++) {
        if(obat[i].apotek == apotek && obat[i].deletedAt == null){
            obats.push(obat[i]);
        }
    }
    return res.status(200).json({ msg: "Authorized", obat: obats });
}
exports.getMedicines = getMedicines;

function getSatuan(req, res){
    return res.status(200).json({ msg: "Authorized", satuan: satuan });
}
exports.getSatuan = getSatuan;

module.exports = { getMedicines, getSatuan };