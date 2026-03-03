const express = require("express");
const app = express();
const cors = require("cors");
const port = 3042;

app.use(cors());
app.use(express.json());

const balances = {
  "027574966e85ade37db893471cfc6aa12ea75ce9f4ca2029208b60def72b6f2eca": 100,
  "03a179fc6dbdd625b735b69eaa6676561257317f19d6cb4ed697f206ff1326174e": 50,
  "022c38b5205ed285ad9f5e277cbc6bc21323f625ca6613c650e516508791717504": 75,
};

app.get("/balance/:address", (req, res) => {
  const { address } = req.params;
  const balance = balances[address] || 0;
  res.send({ balance });
});

const { utf8ToBytes } = require("ethereum-cryptography/utils");
const { keccak256 } = require("ethereum-cryptography/keccak");
const { secp256k1 } = require("ethereum-cryptography/secp256k1");

app.post("/send", (req, res) => {
  const { sender, recipient, amount, hexSign } = req.body;

  if (!recipient || recipient.trim() === "") {
    return res.status(400).send({ message: "Recipient address is required!" });
  }
  
  if (sender === recipient) {
    return res.status(400).send({ message: "Cannot send to yourself!" });
  }
  
  const message = {
    sender,
    amount,
    recipient
  };
  
  const messageString = JSON.stringify(message);
  const messageHash = keccak256(utf8ToBytes(messageString));

  try {
    const isSigned = secp256k1.verify(hexSign, messageHash, sender);

    if (isSigned) {
      setInitialBalance(sender);
      setInitialBalance(recipient);

      if (balances[sender] < amount) {
        res.status(400).send({ message: "Not enough funds!" });
      } else {
        balances[sender] -= amount;
        balances[recipient] += amount;
        res.send({ balance: balances[sender] });
      }
    } else {
      res.status(400).send({ message: "Invalid Signature!" });
    }
  } catch (error) {
    res.status(400).send({ message: "Error verifying signature" });
  }
});

app.listen(port, () => {
  console.log(`Listening on port ${port}!`);
});

function setInitialBalance(address) {
  if (!balances[address]) {
    balances[address] = 0;
  }
}
