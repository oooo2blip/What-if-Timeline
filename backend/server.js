const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

function getTimestamp() {
  return new Date().toISOString();
}

function getTagsForEntity(entityId, tagTable, entityIdColumn) {
  const tags = db.prepare(`
    SELECT t.id, t.name, t.color 
    FROM tags t 
    JOIN ${tagTable} nt ON t.id = nt.tag_id 
    WHERE nt.${entityIdColumn} = ?
  `).all(entityId);
  return tags;
}

function getBranchesWithTags(nodeId, parentBranchId = null) {
  const branches = db.prepare(`
    SELECT * FROM branches 
    WHERE node_id = ? AND parent_branch_id IS ?
    ORDER BY created_at
  `).all(nodeId, parentBranchId);

  for (const branch of branches) {
    branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
    branch.children = getBranchesWithTags(nodeId, branch.id);
  }

  return branches;
}

app.get('/api/nodes', (req, res) => {
  try {
    const nodes = db.prepare('SELECT * FROM nodes ORDER BY date').all();
    
    for (const node of nodes) {
      node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
      node.branches = getBranchesWithTags(node.id, null);
    }
    
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nodes/:id', (req, res) => {
  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(req.params.id);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }
    
    node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
    node.branches = getBranchesWithTags(node.id, null);
    
    res.json(node);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/nodes', (req, res) => {
  const { title, content, date, tags = [] } = req.body;
  
  if (!title || !date) {
    return res.status(400).json({ error: '标题和日期为必填项' });
  }

  const id = uuidv4();
  const now = getTimestamp();

  try {
    db.prepare(
      'INSERT INTO nodes (id, title, content, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(id, title, content, date, now, now);

    for (const tagName of tags) {
      let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
      if (!tag) {
        const tagId = uuidv4();
        db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
        tag = { id: tagId };
      }
      db.prepare('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)').run(id, tag.id);
    }

    const newNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(id);
    newNode.tags = getTagsForEntity(id, 'node_tags', 'node_id');
    newNode.branches = [];
    
    res.status(201).json(newNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/nodes/:id', (req, res) => {
  const { title, content, date, tags } = req.body;
  const nodeId = req.params.id;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }
    if (date !== undefined) {
      updates.push('date = ?');
      values.push(date);
    }
    
    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, nodeId);
      db.prepare(`UPDATE nodes SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    if (tags !== undefined) {
      db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
      
      for (const tagName of tags) {
        let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
        if (!tag) {
          const tagId = uuidv4();
          db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
          tag = { id: tagId };
        }
        db.prepare('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)').run(nodeId, tag.id);
      }
    }

    const updatedNode = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    updatedNode.tags = getTagsForEntity(nodeId, 'node_tags', 'node_id');
    updatedNode.branches = getBranchesWithTags(nodeId, null);
    
    res.json(updatedNode);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/nodes/:id', (req, res) => {
  const nodeId = req.params.id;

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    db.prepare('DELETE FROM node_tags WHERE node_id = ?').run(nodeId);
    db.prepare('DELETE FROM branch_tags WHERE branch_id IN (SELECT id FROM branches WHERE node_id = ?)').run(nodeId);
    db.prepare('DELETE FROM branches WHERE node_id = ?').run(nodeId);
    db.prepare('DELETE FROM nodes WHERE id = ?').run(nodeId);

    res.json({ message: '节点已删除', id: nodeId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/nodes/:nodeId/branches', (req, res) => {
  try {
    const nodeId = req.params.nodeId;
    const branches = getBranchesWithTags(nodeId, null);
    res.json(branches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/branches/:id', (req, res) => {
  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(req.params.id);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }
    
    branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
    branch.children = getBranchesWithTags(branch.node_id, branch.id);
    
    res.json(branch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/nodes/:nodeId/branches', (req, res) => {
  const { title, content, parentBranchId, tags = [] } = req.body;
  const nodeId = req.params.nodeId;

  if (!title) {
    return res.status(400).json({ error: '标题为必填项' });
  }

  try {
    const node = db.prepare('SELECT * FROM nodes WHERE id = ?').get(nodeId);
    if (!node) {
      return res.status(404).json({ error: '节点不存在' });
    }

    if (parentBranchId) {
      const parentBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(parentBranchId);
      if (!parentBranch) {
        return res.status(404).json({ error: '父分支不存在' });
      }
    }

    const id = uuidv4();
    const now = getTimestamp();

    db.prepare(
      'INSERT INTO branches (id, node_id, parent_branch_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, nodeId, parentBranchId, title, content, now, now);

    for (const tagName of tags) {
      let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
      if (!tag) {
        const tagId = uuidv4();
        db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
        tag = { id: tagId };
      }
      db.prepare('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)').run(id, tag.id);
    }

    const newBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(id);
    newBranch.tags = getTagsForEntity(id, 'branch_tags', 'branch_id');
    newBranch.children = [];
    
    res.status(201).json(newBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/branches/:id', (req, res) => {
  const { title, content, tags } = req.body;
  const branchId = req.params.id;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    const now = getTimestamp();
    const updates = [];
    const values = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      values.push(content);
    }
    
    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(now, branchId);
      db.prepare(`UPDATE branches SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    if (tags !== undefined) {
      db.prepare('DELETE FROM branch_tags WHERE branch_id = ?').run(branchId);
      
      for (const tagName of tags) {
        let tag = db.prepare('SELECT * FROM tags WHERE name = ?').get(tagName);
        if (!tag) {
          const tagId = uuidv4();
          db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
          tag = { id: tagId };
        }
        db.prepare('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)').run(branchId, tag.id);
      }
    }

    const updatedBranch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    updatedBranch.tags = getTagsForEntity(branchId, 'branch_tags', 'branch_id');
    updatedBranch.children = getBranchesWithTags(updatedBranch.node_id, branchId);
    
    res.json(updatedBranch);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/branches/:id', (req, res) => {
  const branchId = req.params.id;

  try {
    const branch = db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId);
    if (!branch) {
      return res.status(404).json({ error: '分支不存在' });
    }

    function deleteBranchTree(id) {
      const children = db.prepare('SELECT id FROM branches WHERE parent_branch_id = ?').all(id);
      for (const child of children) {
        deleteBranchTree(child.id);
      }
      db.prepare('DELETE FROM branch_tags WHERE branch_id = ?').run(id);
      db.prepare('DELETE FROM branches WHERE id = ?').run(id);
    }

    deleteBranchTree(branchId);

    res.json({ message: '分支已删除', id: branchId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/tags', (req, res) => {
  try {
    const tags = db.prepare('SELECT * FROM tags').all();
    res.json(tags);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/search', (req, res) => {
  const { keyword, tag } = req.query;

  try {
    let nodes = [];
    let branches = [];

    if (keyword) {
      const searchPattern = `%${keyword}%`;
      
      nodes = db.prepare(`
        SELECT * FROM nodes 
        WHERE title LIKE ? OR content LIKE ?
      `).all(searchPattern, searchPattern);

      for (const node of nodes) {
        node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
      }

      branches = db.prepare(`
        SELECT * FROM branches 
        WHERE title LIKE ? OR content LIKE ?
      `).all(searchPattern, searchPattern);

      for (const branch of branches) {
        branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
      }
    } else if (tag) {
      nodes = db.prepare(`
        SELECT n.* FROM nodes n
        JOIN node_tags nt ON n.id = nt.node_id
        JOIN tags t ON nt.tag_id = t.id
        WHERE t.name = ?
      `).all(tag);

      for (const node of nodes) {
        node.tags = getTagsForEntity(node.id, 'node_tags', 'node_id');
      }

      branches = db.prepare(`
        SELECT b.* FROM branches b
        JOIN branch_tags bt ON b.id = bt.branch_id
        JOIN tags t ON bt.tag_id = t.id
        WHERE t.name = ?
      `).all(tag);

      for (const branch of branches) {
        branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
      }
    }

    res.json({ nodes, branches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function startServer() {
  try {
    await db.init();
    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('数据库初始化失败:', err);
    process.exit(1);
  }
}

startServer();
