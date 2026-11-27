const mongoose = require("mongoose");
const Schema = mongoose.Schema;

let astroSchema = new Schema({
    image: { type: String},
    imageHighRes: {type: String},
    tag:[{ type:String}],
    date:{type: Number} //ex 2022 
});

module.exports = mongoose.model("astro", astroSchema,"astro");